import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import { DeadlineText, Empty, FieldError, SaveButton, Tag, selectClass } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { actions, isOpen, isValidStudentId, useStore } from "@/lib/store";
import { COURSES, HOUSEHOLD_INCOME_BRACKETS, STANDARD_PH_DOCUMENTS, YEAR_LEVELS, type Scholarship } from "@/lib/seed";

export const Route = createFileRoute("/student/scholarship/$id")({
  head: () => ({ meta: [{ title: "Scholarship Details - ISKOEASE" }, { name: "description", content: "Requirements, benefits, and how to apply." }] }),
  component: Details,
});

function Details() {
  const { id } = Route.useParams();
  const s = useStore((st) => st.scholarships.find((x) => x.id === id));
  const applied = useStore((st) => st.applications.some((a) => a.scholarshipId === id && a.email === st.profile.email));
  const [open, setOpen] = useState(false);

  if (!s) return <Empty title="Scholarship not found" description="It may have been removed by the institution." action={<Button asChild variant="outline"><Link to="/student/scholarships">Back to listings</Link></Button>} />;
  const canApply = isOpen(s) && !applied;

  return (
    <>
      <Link to="/student/scholarships" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to listings
      </Link>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {s.posterUrl && (
          <img
            src={s.posterUrl}
            alt={`${s.title} poster`}
            className="max-h-96 w-full border-b border-border object-cover"
          />
        )}
        <div className="border-b border-border p-6">
          <div className="flex flex-wrap gap-2"><Tag>{s.category}</Tag><Tag>{s.location}</Tag></div>
          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-foreground">{s.title}</h1>
          <p className="text-sm text-muted-foreground">{s.provider}</p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm"><span className="font-medium">Deadline: </span><DeadlineText date={s.deadline} /></span>
            <div className="flex gap-2">
              <SaveButton id={s.id} size="default" />
              <Button onClick={() => setOpen(true)} disabled={!canApply}>{applied ? "Already applied" : isOpen(s) ? "Apply now" : "Closed"}</Button>
            </div>
          </div>
        </div>
        <div className="grid gap-6 p-6 md:grid-cols-2">
          <Block title="Description"><p>{s.description}</p></Block>
          <Block title="Benefits"><p>{s.benefits}</p></Block>
          <Block title="Eligibility requirements"><List items={s.eligibility} /></Block>
          <Block title="Required documents"><List items={s.documents} /></Block>
          <Block title="Application instructions" className="md:col-span-2"><p>{s.instructions}</p></Block>
        </div>
      </div>
      <ApplyDialog s={s} open={open} onOpenChange={setOpen} />
    </>
  );
}

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 className="mb-2 text-sm font-semibold text-foreground">{title}</h2>
      <div className="text-sm leading-relaxed text-foreground/80">{children}</div>
    </div>
  );
}

function List({ items }: { items: string[] }) {
  return <ul className="list-disc space-y-1 pl-5">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
}

function ApplyDialog({ s, open, onOpenChange }: { s: Scholarship; open: boolean; onOpenChange: (v: boolean) => void }) {
  const profile = useStore((st) => st.profile);
  const navigate = useNavigate();
  const [form, setForm] = useState({
    studentId: profile.studentId,
    name: profile.name,
    email: profile.email,
    contactNumber: profile.contactNumber,
    birthDate: "",
    citizenship: "Filipino",
    address: "",
    school: profile.school,
    course: profile.course,
    yearLevel: profile.yearLevel,
    gwa: profile.gwa,
    guardianName: "",
    guardianOccupation: "",
    householdIncome: HOUSEHOLD_INCOME_BRACKETS[0] ?? "Below PHP 150,000",
    statement: "",
  });
  const [files, setFiles] = useState<Record<string, string>>({});
  const [certified, setCertified] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const up = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const requiredDocs = Array.from(new Set([...STANDARD_PH_DOCUMENTS, ...s.documents]));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    if (!form.studentId.trim()) {
      err["studentId"] = "Student ID number is required.";
    } else if (!isValidStudentId(form.studentId)) {
      err["studentId"] = "Enter a valid Student ID number (e.g. 12-34567).";
    }
    if (!form.name.trim()) err["name"] = "Full name is required.";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err["email"] = "Enter a valid email address.";
    if (!form.contactNumber.trim()) err["contactNumber"] = "Contact number is required.";
    if (!form.birthDate) err["birthDate"] = "Date of birth is required.";
    if (!form.citizenship.trim()) err["citizenship"] = "Citizenship is required.";
    if (!form.address.trim()) err["address"] = "Permanent home address is required.";
    if (!form.school.trim()) err["school"] = "School is required.";
    if (!form.course.trim()) err["course"] = "Course / degree program is required.";
    if (!form.yearLevel) err["yearLevel"] = "Select a year level.";
    if (!form.gwa.trim()) err["gwa"] = "Current GWA / GPA is required.";
    if (!form.guardianName.trim()) err["guardianName"] = "Parent / guardian name is required.";
    if (!form.guardianOccupation.trim()) err["guardianOccupation"] = "Parent / guardian occupation is required.";
    if (!form.householdIncome) err["householdIncome"] = "Select annual household income.";
    if (form.statement.trim().length < 20) err["statement"] = "Write at least 20 characters.";
    requiredDocs.forEach((d) => {
      if (!files[d]) err[d] = "Attach this document.";
    });
    if (!certified) err["certified"] = "You must certify that all submitted information is true and accurate.";
    setErrors(err);
    if (Object.keys(err).length) return;

    await actions.submitApplication({
      scholarshipId: s.id,
      scholarshipTitle: s.title,
      name: form.name.trim(),
      email: form.email.trim(),
      school: form.school.trim(),
      course: form.course.trim(),
      yearLevel: form.yearLevel,
      statement: form.statement.trim(),
      documents: requiredDocs.map((d) => `${d}: ${files[d]}`),
      details: {
        studentId: form.studentId.trim(),
        contactNumber: form.contactNumber.trim(),
        birthDate: form.birthDate,
        citizenship: form.citizenship.trim(),
        address: form.address.trim(),
        gwa: form.gwa.trim(),
        guardianName: form.guardianName.trim(),
        guardianOccupation: form.guardianOccupation.trim(),
        householdIncome: form.householdIncome,
      },
    });
    toast.success("Application submitted");
    setDone(true);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) setDone(false); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {done ? (
          <div className="py-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-success" />
            <h2 className="mt-3 text-lg font-semibold">Application submitted</h2>
            <p className="mt-1 text-sm text-muted-foreground">You can follow its status in My Applications.</p>
            <Button className="mt-5" onClick={() => navigate({ to: "/student/applications" })}>Go to My Applications</Button>
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Apply: {s.title}</DialogTitle>
              <DialogDescription>{s.provider}</DialogDescription>
            </DialogHeader>
            <div className="flex gap-2 rounded-md bg-info-soft p-3 text-xs text-primary">
              <Info className="h-4 w-4 shrink-0" />
              Complete all Philippine standard scholarship requirements and attach all required documents below.
            </div>
            <form onSubmit={submit} className="space-y-5" noValidate>
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-foreground">1. Personal &amp; Academic Information</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <F label="Student ID Number" err={errors["studentId"]}>
                    <Input value={form.studentId} onChange={up("studentId")} placeholder="e.g. 12-34567" />
                  </F>
                  <F label="Full Name" err={errors["name"]}>
                    <Input value={form.name} onChange={up("name")} placeholder="Juan Dela Cruz" />
                  </F>
                  <F label="NEMSU Email Address" err={errors["email"]}>
                    <Input type="email" value={form.email} onChange={up("email")} placeholder="example@nemsu.edu.ph" />
                  </F>
                  <F label="Contact Number" err={errors["contactNumber"]}>
                    <Input value={form.contactNumber} onChange={up("contactNumber")} placeholder="0917-555-0142" />
                  </F>
                  <F label="Date of Birth" err={errors["birthDate"]}>
                    <Input type="date" value={form.birthDate} onChange={up("birthDate")} />
                  </F>
                  <F label="Citizenship" err={errors["citizenship"]}>
                    <Input value={form.citizenship} onChange={up("citizenship")} placeholder="Filipino" />
                  </F>
                </div>
                <F label="Permanent Home Address (Barangay, City/Municipality, Province)" err={errors["address"]}>
                  <Input value={form.address} onChange={up("address")} placeholder="Purok 1, Brgy. Rosario, Tandag City, Surigao del Sur" />
                </F>
                <div className="grid gap-3 sm:grid-cols-2">
                  <F label="School / University" err={errors["school"]}>
                    <Input value={form.school} onChange={up("school")} />
                  </F>
                  <F label="Course / Degree Program" err={errors["course"]}>
                    <select className={selectClass} value={form.course} onChange={up("course")}>
                      <option value="">Select course</option>
                      {COURSES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </F>
                  <F label="Year Level" err={errors["yearLevel"]}>
                    <select className={selectClass} value={form.yearLevel} onChange={up("yearLevel")}>
                      <option value="">Select</option>
                      {YEAR_LEVELS.map((y) => <option key={y}>{y}</option>)}
                    </select>
                  </F>
                  <F label="Current GWA / GPA" err={errors["gwa"]}>
                    <Input value={form.gwa} onChange={up("gwa")} placeholder="e.g. 1.50 or 92%" />
                  </F>
                </div>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground">2. Household &amp; Financial Background</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <F label="Parent / Guardian Full Name" err={errors["guardianName"]}>
                    <Input value={form.guardianName} onChange={up("guardianName")} placeholder="Parent or legal guardian" />
                  </F>
                  <F label="Parent / Guardian Occupation" err={errors["guardianOccupation"]}>
                    <Input value={form.guardianOccupation} onChange={up("guardianOccupation")} placeholder="e.g. Farmer, Teacher, Self-employed" />
                  </F>
                </div>
                <F label="Annual Household Gross Income" err={errors["householdIncome"]}>
                  <select className={selectClass} value={form.householdIncome} onChange={up("householdIncome")}>
                    {HOUSEHOLD_INCOME_BRACKETS.map((b) => <option key={b} value={b}>{b}</option>)}
                  </select>
                </F>
              </div>

              <div className="space-y-3 border-t border-border pt-4">
                <h3 className="text-sm font-semibold text-foreground">3. Statement of Purpose</h3>
                <F label="Why are you applying for this scholarship?" err={errors["statement"]}>
                  <Textarea rows={4} value={form.statement} onChange={up("statement")} placeholder="Describe your academic goals, financial need, and how this scholarship will help you..." />
                </F>
              </div>

              <div className="space-y-2 border-t border-border pt-4">
                <Label className="text-sm font-semibold">4. Required Documentary Requirements</Label>
                <p className="text-xs text-muted-foreground">Attach all standard Philippine scholarship documents and program-specific files.</p>
                {requiredDocs.map((d) => (
                  <div key={d}>
                    <div className="flex flex-col gap-1.5 rounded-md border border-border p-2.5 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm">{d}</span>
                      <input
                        type="file"
                        className="text-xs file:mr-2 file:rounded file:border-0 file:bg-secondary file:px-2.5 file:py-1 file:text-xs file:font-medium"
                        onChange={(e) => setFiles({ ...files, [d]: e.target.files?.[0]?.name ?? "" })}
                      />
                    </div>
                    <FieldError msg={errors[d]} />
                  </div>
                ))}
              </div>

              <div className="space-y-1.5 border-t border-border pt-4">
                <div className="flex items-start gap-2.5">
                  <Checkbox
                    id="app-certify"
                    checked={certified}
                    onCheckedChange={(v) => setCertified(v === true)}
                    className="mt-0.5"
                  />
                  <Label htmlFor="app-certify" className="text-xs font-normal leading-relaxed text-muted-foreground">
                    I hereby certify that all information and supporting documents submitted in this application are true, complete, and accurate to the best of my knowledge.
                  </Label>
                </div>
                <FieldError msg={errors["certified"]} />
              </div>

              <Button type="submit" className="w-full">Submit application</Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function F({ label, err, children }: { label: string; err?: string | undefined; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      <FieldError msg={err} />
    </div>
  );
}
