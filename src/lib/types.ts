export const LOAN_TYPES = [
  "Personal",
  "Home",
  "Gold",
  "Vehicle",
  "Business",
  "Education",
  "Agriculture",
  "Other",
] as const;

export type LoanType = (typeof LOAN_TYPES)[number];

export const CLIENT_STATUSES = [
  "Lead",
  "Documents",
  "Applied",
  "Approved",
  "Disbursed",
  "Rejected",
] as const;

export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const ACTIVITY_TYPES = ["call", "visit", "note", "status"] as const;

export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface Client {
  id: string;
  owner: string;
  name: string;
  loan_type: string;
  amount: number;
  mobile: string;
  alt_contact: string | null;
  place: string;
  status: ClientStatus;
  status_changed_at: string;
  next_follow_up: string | null;
  notes: string | null;
  created_at: string;
}

export interface ClientInput {
  name: string;
  loan_type: string;
  amount: number;
  mobile: string;
  alt_contact: string | null;
  place: string;
  status: ClientStatus;
  next_follow_up: string | null;
  notes: string | null;
}

export interface Activity {
  id: string;
  client_id: string;
  owner: string;
  type: ActivityType;
  text: string;
  created_at: string;
}

export type ClientSortOption =
  | "newest"
  | "oldest"
  | "amount_desc"
  | "amount_asc"
  | "name_asc";
