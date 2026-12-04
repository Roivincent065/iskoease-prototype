export type Category = "Government" | "Private Foundation" | "University" | "Local Government";
export type AppStatus = "Submitted" | "Under Review" | "Approved" | "Rejected";

export interface Scholarship {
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
  deadline: string; // YYYY-MM-DD
  active: boolean;
  posterUrl?: string | undefined;
  createdAt: string;
}

export interface Announcement {
  id: string;
  title: string;
  institution: string;
  date: string;
  content: string;
}

export interface ApplicationDetails {
  studentId: string;
  contactNumber: string;
  birthDate: string;
  citizenship: string;
  address: string;
  gwa: string;
  guardianName: string;
  guardianOccupation: string;
  householdIncome: string;
}

export interface Application {
  id: string;
  scholarshipId: string;
  scholarshipTitle: string;
  name: string;
  email: string;
  school: string;
  course: string;
  yearLevel: string;
  statement: string;
  documents: string[];
  details?: ApplicationDetails | undefined;
  status: AppStatus;
  submittedAt: string;
}

export interface Profile {
  studentId: string;
  name: string;
  email: string;
  contactNumber: string;
  school: string;
  course: string;
  yearLevel: string;
  gwa: string;
  preferredCategories: Category[];
  preferredLocation: string;
  financialNeed: string;
}

export interface UserAccount {
  id: string;
  email: string;
  password?: string | undefined;
  role: "student" | "admin";
  authProvider: "email" | "google";
  acceptedTermsAt: string;
  profile: Profile;
}

export const CATEGORIES: Category[] = ["Government", "Private Foundation", "University", "Local Government"];
export const STATUSES: AppStatus[] = ["Submitted", "Under Review", "Approved", "Rejected"];
export const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];
export const COURSES = [
  "BS Computer Science",
  "BS Information Technology",
  "BS Civil Engineering",
  "BS Electrical Engineering",
  "BS Mechanical Engineering",
  "BS Accountancy",
  "BS Business Administration",
  "BS Hospitality Management",
  "BS Tourism Management",
  "BS Agriculture",
  "BS Forestry",
  "BS Fisheries",
  "BS Biology",
  "BS Mathematics",
  "BS Environmental Science",
  "BS Psychology",
  "Bachelor of Elementary Education",
  "Bachelor of Secondary Education",
  "AB Political Science",
  "BA English Language",
  "BS Criminology",
  "Other",
];
export const PREFERRED_LOCATIONS = ["Any", "Nationwide", "Metro Manila", "Quezon City", "Cebu", "Davao"];
export const FINANCIAL_NEED_OPTIONS = [
  "Full Tuition + Stipend",
  "Tuition Assistance",
  "Living / Book Allowance",
  "Merit-Based",
];
export const HOUSEHOLD_INCOME_BRACKETS = [
  "Below PHP 150,000",
  "PHP 150,000 - PHP 300,000",
  "PHP 300,001 - PHP 500,000",
  "Above PHP 500,000",
];
export const STANDARD_PH_DOCUMENTS = [
  "Certificate of Registration (COR) / Enrollment",
  "Latest Grade Report / Transcript of Records (TOR)",
  "Certificate of Good Moral Character",
  "PSA Birth Certificate",
  "Barangay Certificate of Indigency / Residency",
  "Parent's Income Tax Return (ITR) or BIR Tax Exemption",
  "Valid School ID / 2x2 ID Photo",
];

export const seedScholarships: Scholarship[] = [];

export const seedAnnouncements: Announcement[] = [];

export const seedApplications: Application[] = [];

export const seedProfile: Profile = {
  studentId: "",
  name: "",
  email: "",
  contactNumber: "",
  school: "North Eastern Mindanao State University",
  course: "",
  yearLevel: "1st Year",
  gwa: "",
  preferredCategories: ["Government"],
  preferredLocation: "Nationwide",
  financialNeed: "Full Tuition + Stipend",
};

export const seedAccounts: UserAccount[] = [];
