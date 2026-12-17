export const APPLICATION_STATUSES = [
  'Wishlist',
  'Applied',
  'Assessment',
  'Interviewing',
  'Offer',
  'Accepted',
  'Rejected',
  'Withdrawn',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const WORK_MODES = ['Remote', 'Hybrid', 'On-site'] as const;
export type WorkMode = (typeof WORK_MODES)[number];

export const PRIORITIES = ['High', 'Medium', 'Low'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const INTERVIEW_MODES = ['Video', 'In-person', 'Phone', 'Online Test'] as const;
export type InterviewMode = (typeof INTERVIEW_MODES)[number];

export const INTERVIEW_OUTCOMES = [
  'Upcoming',
  'Passed',
  'Failed',
  'Rescheduled',
  'Cancelled',
] as const;
export type InterviewOutcome = (typeof INTERVIEW_OUTCOMES)[number];

export const NOTE_CATEGORIES = [
  'DSA & Coding',
  'System Design',
  'Behavioral / HR',
  'Company Research',
  'Role-Specific',
  'Questions to Ask',
] as const;
export type NoteCategory = (typeof NOTE_CATEGORIES)[number];

export interface Company {
  id: number;
  name: string;
  industry: string;
  website: string;
  location: string;
  recruiter_name: string;
  recruiter_email: string;
  tech_stack: string;
  notes: string;
  application_count: number;
  note_count: number;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: number;
  company_id: number | null;
  company_name: string;
  role: string;
  status: ApplicationStatus;
  work_mode: WorkMode;
  location: string;
  compensation: string;
  job_url: string;
  source: string;
  priority: Priority;
  applied_date: string;
  deadline: string;
  notes: string;
  interview_count?: number;
  next_interview_at?: string | null;
  note_count?: number;
  created_at: string;
  updated_at: string;
}

export interface StatusHistoryItem {
  id: number;
  application_id: number;
  from_status: string | null;
  to_status: ApplicationStatus;
  note: string;
  changed_at: string;
  company_name?: string;
  role?: string;
}

export interface Interview {
  id: number;
  application_id: number;
  round_name: string;
  scheduled_at: string;
  duration_minutes: number;
  mode: InterviewMode;
  location_or_link: string;
  interviewer_name: string;
  interviewer_role: string;
  outcome: InterviewOutcome;
  feedback: string;
  company_name?: string;
  role?: string;
  application_status?: ApplicationStatus;
  created_at: string;
  updated_at: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface PrepNote {
  id: number;
  title: string;
  category: NoteCategory;
  company_id: number | null;
  application_id: number | null;
  company_name?: string | null;
  application_role?: string | null;
  content: string;
  checklist: ChecklistItem[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApplicationDetail extends Application {
  company: Company | null;
  interviews: Interview[];
  history: StatusHistoryItem[];
  prepNotes: PrepNote[];
}

export interface DashboardData {
  kpis: {
    totalApplications: number;
    submittedCount: number;
    activeCount: number;
    offersCount: number;
    upcomingInterviewsCount: number;
    responseRate: number;
    interviewRate: number;
    companyCount: number;
    prepNotesCount: number;
    prepCompletionRate: number;
    completedPrepTasks: number;
    totalPrepTasks: number;
  };
  statusCounts: Record<string, number>;
  weeklyActivity: Array<{
    label: string;
    applications: number;
    interviews: number;
  }>;
  upcomingInterviews: Interview[];
  upcomingDeadlines: Application[];
  recentHistory: StatusHistoryItem[];
}
