// ── Shared API types ───────────────────────────────────────────────────────────

export interface EvidenceLink {
  label: string;
  url: string;
}

export interface Entry {
  id: string;
  title: string;
  description: string | null;
  start_date: string; // ISO YYYY-MM-DD
  end_date: string | null;
  project: string | null;
  category: string | null;
  skills: string[];
  outcome: string | null;
  evidence_links: EvidenceLink[];
  created_at: string;
  updated_at: string;
}

export interface EntryCreate {
  title: string;
  description?: string;
  start_date: string;
  end_date?: string;
  project?: string;
  category?: string;
  skills?: string[];
  outcome?: string;
  evidence_links?: EvidenceLink[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}

export interface Review {
  id: string;
  review_type: "weekly" | "monthly";
  period_start: string;
  period_end: string;
  summary: string | null;
  challenges: string | null;
  learnings: string | null;
  next_steps: string | null;
  created_at: string;
  updated_at: string;
}

export interface DashboardData {
  total_entries: number;
  total_projects: number;
  total_skills: number;
  entries_this_month: number;
  last_5_entries: Entry[];
  entries_per_month: { month: string; count: number }[];
  current_week_review_exists: boolean;
  current_month_review_exists: boolean;
}

export interface AppraisalSummary {
  start_date: string;
  end_date: string;
  total_entries: number;
  total_evidence: number;
  by_project: { project: string | null; count: number }[];
  by_category: { category: string | null; count: number }[];
  top_skills: { skill: string; count: number }[];
  outcomes: string[];
}

export interface ApiError {
  error: { code: string; message: string };
}
