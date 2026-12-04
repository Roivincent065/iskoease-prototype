import { useSyncExternalStore } from "react";
import { getSupabase } from "./supabase";
import {
  seedAnnouncements,
  seedProfile,
  seedScholarships,
  type Announcement,
  type Application,
  type ApplicationDetails,
  type AppStatus,
  type Category,
  type Profile,
  type Scholarship,
} from "./seed";

export type Role = "student" | "admin" | null;

export interface GoogleAccountSummary {
  id: string;
  email: string;
  name: string;
}

export interface State {
  role: Role;
  currentUserId: string | null;
  googleAccounts: GoogleAccountSummary[];
  scholarships: Scholarship[];
  announcements: Announcement[];
  applications: Application[];
  saved: string[];
  profile: Profile;
  loaded: boolean;
}

const initial: State = {
  role: null,
  currentUserId: null,
  googleAccounts: [],
  scholarships: seedScholarships,
  announcements: seedAnnouncements,
  applications: [],
  saved: [],
  profile: seedProfile,
  loaded: false,
};

let state: State = initial;
let loadingPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  notify();
}

const uid = () => Math.random().toString(36).slice(2, 10);
const today = () => new Date().toISOString().slice(0, 10);

interface DbScholarshipRow {
  id: string;
  title: string;
  provider: string;
  category: Category;
  location: string;
  description: string;
  benefits: string;
  eligibility: string[];
  documents: string[];
  instructions: string;
  deadline: string;
  active: boolean;
  poster_url: string;
  created_at: string;
}

interface DbApplicationRow {
  id: string;
  scholarship_id: string;
  user_id: string | null;
  scholarship_title: string;
  name: string;
  email: string;
  school: string;
  course: string;
  year_level: string;
  statement: string;
  documents: string[];
  details: ApplicationDetails | Record<string, never>;
  status: AppStatus;
  submitted_at: string;
}

interface DbProfileRow {
  student_id: string;
  name: string;
  email: string;
  contact_number: string;
  school: string;
  course: string;
  year_level: string;
  gwa: string;
  preferred_categories: Category[];
  preferred_location: string;
  financial_need: string;
}

function mapScholarship(row: DbScholarshipRow): Scholarship {
  return {
    id: row.id,
    title: row.title,
    provider: row.provider,
    category: row.category,
    location: row.location,
    description: row.description,
    benefits: row.benefits,
    eligibility: Array.isArray(row.eligibility) ? row.eligibility : [],
    documents: Array.isArray(row.documents) ? row.documents : [],
    instructions: row.instructions,
    deadline: row.deadline,
    active: Boolean(row.active),
    posterUrl: row.poster_url || undefined,
    createdAt: row.created_at,
  };
}

function mapApplication(row: DbApplicationRow): Application {
  const hasDetails = row.details && Object.keys(row.details).length > 0;
  return {
    id: row.id,
    scholarshipId: row.scholarship_id,
    scholarshipTitle: row.scholarship_title,
    name: row.name,
    email: row.email,
    school: row.school,
    course: row.course,
    yearLevel: row.year_level,
    statement: row.statement,
    documents: Array.isArray(row.documents) ? row.documents : [],
    details: hasDetails ? (row.details as ApplicationDetails) : undefined,
    status: row.status,
    submittedAt: row.submitted_at,
  };
}

async function fetchAllFromSupabase(): Promise<Omit<State, "loaded">> {
  const sb = getSupabase();

  const [sessionRes, scRes, anRes] = await Promise.all([
    sb.auth.getSession(),
    sb.from("scholarships").select("*").order("created_at", { ascending: false }),
    sb.from("announcements").select("*").order("date", { ascending: false }),
  ]);

  const scholarships = ((scRes.data ?? []) as DbScholarshipRow[]).map(mapScholarship);
  const announcements = (anRes.data ?? []) as Announcement[];
  const user = sessionRes.data.session?.user ?? null;

  if (!user) {
    return {
      role: null,
      currentUserId: null,
      googleAccounts: [],
      scholarships,
      announcements,
      applications: [],
      saved: [],
      profile: seedProfile,
    };
  }

  const [roleRes, profRes, appRes, savedRes] = await Promise.all([
    sb.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
    sb.from("student_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    sb.from("applications").select("*").order("submitted_at", { ascending: false }),
    sb.from("saved_scholarships").select("scholarship_id").eq("user_id", user.id),
  ]);

  const role: Role = (roleRes.data?.role as Role | undefined) ?? "student";
  const p = profRes.data as DbProfileRow | null;
  const profile: Profile = p
    ? {
        studentId: p.student_id ?? "",
        name: p.name ?? "",
        email: p.email || user.email || "",
        contactNumber: p.contact_number ?? "",
        school: p.school || "North Eastern Mindanao State University",
        course: p.course ?? "",
        yearLevel: p.year_level || "1st Year",
        gwa: p.gwa ?? "",
        preferredCategories: Array.isArray(p.preferred_categories) && p.preferred_categories.length
          ? p.preferred_categories
          : ["Government"],
        preferredLocation: p.preferred_location || "Nationwide",
        financialNeed: p.financial_need || "Full Tuition + Stipend",
      }
    : { ...seedProfile, email: user.email ?? "" };

  return {
    role,
    currentUserId: user.id,
    googleAccounts: [],
    scholarships,
    announcements,
    applications: ((appRes.data ?? []) as DbApplicationRow[]).map(mapApplication),
    saved: ((savedRes.data ?? []) as { scholarship_id: string }[]).map((r) => r.scholarship_id),
    profile,
  };
}

function ensureLoaded() {
  if (state.loaded || loadingPromise || typeof window === "undefined") return;
  loadingPromise = fetchAllFromSupabase()
    .then((payload) => {
      setState({ ...payload, loaded: true });
    })
    .catch(() => {
      setState({ loaded: true });
    })
    .finally(() => {
      loadingPromise = null;
    });
}

export function useStore<T>(selector: (s: State) => T): T {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      ensureLoaded();
      return () => listeners.delete(cb);
    },
    () => {
      ensureLoaded();
      return selector(state);
    },
    () => selector(initial),
  );
}

export const isNemsuEmail = (email: string) => email.trim().toLowerCase().endsWith("@nemsu.edu.ph");
export const isValidStudentId = (id: string) => /^\d{2}-\d{5}$/.test(id.trim());

export const actions = {
  hydrate: async () => {
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  loginWithCredentials: async (
    email: string,
    password: string,
  ): Promise<{ ok: true; role: "student" | "admin" } | { ok: false; error: string }> => {
    const sb = getSupabase();
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      return { ok: false, error: error.message };
    }
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
    return { ok: true, role: payload.role ?? "student" };
  },
  loginWithGoogleOAuth: async (redirectPath: string): Promise<{ ok: true } | { ok: false; error: string }> => {
    const sb = getSupabase();
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}${redirectPath}`,
        queryParams: { hd: "nemsu.edu.ph" },
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  },
  loginWithGoogle: async (
    email: string,
  ): Promise<{ ok: true; isNew: false; role: "student" | "admin" } | { ok: true; isNew: true } | { ok: false; error: string }> => {
    const normalized = email.trim().toLowerCase();
    if (!isNemsuEmail(normalized)) {
      return { ok: false, error: "Only NEMSU Google accounts ending in @nemsu.edu.ph are allowed." };
    }
    const sb = getSupabase();
    const { error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/register`,
        queryParams: { hd: "nemsu.edu.ph", login_hint: normalized },
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, isNew: true };
  },
  registerStudent: async (input: {
    profile: Profile;
    password?: string | undefined;
    authProvider: "email" | "google";
  }): Promise<{ ok: true } | { ok: false; error: string }> => {
    const normalized = input.profile.email.trim().toLowerCase();
    if (!isNemsuEmail(normalized)) {
      return { ok: false, error: "Only NEMSU student accounts ending in @nemsu.edu.ph can register." };
    }

    const sb = getSupabase();
    let userId = state.currentUserId;

    if (input.authProvider === "email") {
      const { data, error } = await sb.auth.signUp({
        email: input.profile.email.trim(),
        password: input.password ?? "",
        options: {
          data: { full_name: input.profile.name.trim() },
        },
      });
      if (error) return { ok: false, error: error.message };
      if (!data.session || !data.user) {
        return {
          ok: false,
          error: "Account created! Please confirm your @nemsu.edu.ph email before signing in.",
        };
      }
      userId = data.user.id;
    }

    if (!userId) {
      const { data } = await sb.auth.getUser();
      userId = data.user?.id ?? null;
    }
    if (!userId) {
      return { ok: false, error: "Unable to verify authenticated user session." };
    }

    const { error: profileError } = await sb.from("student_profiles").upsert({
      user_id: userId,
      student_id: input.profile.studentId.trim(),
      name: input.profile.name.trim(),
      email: input.profile.email.trim(),
      contact_number: input.profile.contactNumber.trim(),
      school: input.profile.school.trim(),
      course: input.profile.course.trim(),
      year_level: input.profile.yearLevel,
      gwa: input.profile.gwa.trim(),
      preferred_categories: input.profile.preferredCategories,
      preferred_location: input.profile.preferredLocation,
      financial_need: input.profile.financialNeed,
      updated_at: new Date().toISOString(),
    });
    if (profileError) return { ok: false, error: profileError.message };

    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
    return { ok: true };
  },
  logout: async () => {
    await getSupabase().auth.signOut();
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  toggleSaved: async (id: string) => {
    const sb = getSupabase();
    if (!state.currentUserId) return;
    const exists = state.saved.includes(id);
    if (exists) {
      await sb.from("saved_scholarships").delete().eq("user_id", state.currentUserId).eq("scholarship_id", id);
    } else {
      await sb.from("saved_scholarships").insert({ user_id: state.currentUserId, scholarship_id: id });
    }
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  submitApplication: async (a: Omit<Application, "id" | "status" | "submittedAt">) => {
    const sb = getSupabase();
    await sb.from("applications").insert({
      id: "ap-" + uid(),
      scholarship_id: a.scholarshipId,
      user_id: state.currentUserId,
      scholarship_title: a.scholarshipTitle,
      name: a.name,
      email: a.email,
      school: a.school,
      course: a.course,
      year_level: a.yearLevel,
      statement: a.statement,
      documents: a.documents,
      details: a.details ?? {},
      status: "Submitted",
      submitted_at: today(),
    });
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  setStatus: async (id: string, status: AppStatus) => {
    await getSupabase().from("applications").update({ status }).eq("id", id);
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  uploadPoster: async (file: File): Promise<string> => {
    const sb = getSupabase();
    const ext = file.name.split(".").pop() || "png";
    const filePath = `posters/${Date.now()}-${uid()}.${ext}`;
    const { error } = await sb.storage.from("scholarship-posters").upload(filePath, file, { upsert: true });
    if (error) throw new Error(error.message);
    const { data } = sb.storage.from("scholarship-posters").getPublicUrl(filePath);
    return data.publicUrl;
  },
  saveScholarship: async (sc: Omit<Scholarship, "id" | "createdAt"> & { id?: string }) => {
    const sb = getSupabase();
    const row = {
      id: sc.id ?? "s-" + uid(),
      title: sc.title,
      provider: sc.provider,
      category: sc.category,
      location: sc.location,
      description: sc.description,
      benefits: sc.benefits,
      eligibility: sc.eligibility,
      documents: sc.documents,
      instructions: sc.instructions,
      deadline: sc.deadline,
      active: sc.active,
      poster_url: sc.posterUrl ?? "",
      created_at: today(),
    };
    if (sc.id) {
      const { created_at: _c, id: _i, ...updateFields } = row;
      await sb.from("scholarships").update(updateFields).eq("id", sc.id);
    } else {
      await sb.from("scholarships").insert(row);
    }
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  deleteScholarship: async (id: string) => {
    await getSupabase().from("scholarships").delete().eq("id", id);
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  saveAnnouncement: async (an: Omit<Announcement, "id"> & { id?: string }) => {
    const sb = getSupabase();
    if (an.id) {
      await sb
        .from("announcements")
        .update({ title: an.title, institution: an.institution, date: an.date, content: an.content })
        .eq("id", an.id);
    } else {
      await sb.from("announcements").insert({
        id: "a-" + uid(),
        title: an.title,
        institution: an.institution,
        date: an.date,
        content: an.content,
      });
    }
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  deleteAnnouncement: async (id: string) => {
    await getSupabase().from("announcements").delete().eq("id", id);
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
  saveProfile: async (profile: Profile) => {
    if (!state.currentUserId) return;
    await getSupabase().from("student_profiles").upsert({
      user_id: state.currentUserId,
      student_id: profile.studentId.trim(),
      name: profile.name.trim(),
      email: profile.email.trim(),
      contact_number: profile.contactNumber.trim(),
      school: profile.school.trim(),
      course: profile.course.trim(),
      year_level: profile.yearLevel,
      gwa: profile.gwa.trim(),
      preferred_categories: profile.preferredCategories,
      preferred_location: profile.preferredLocation,
      financial_need: profile.financialNeed,
      updated_at: new Date().toISOString(),
    });
    const payload = await fetchAllFromSupabase();
    setState({ ...payload, loaded: true });
  },
};

export const formatDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });

export const isOpen = (s: Scholarship) => s.active && s.deadline >= new Date().toISOString().slice(0, 10);
export const daysLeft = (d: string) =>
  Math.ceil(
    (new Date(d + "T00:00:00").getTime() - new Date(new Date().toISOString().slice(0, 10) + "T00:00:00").getTime()) /
      86400000,
  );
