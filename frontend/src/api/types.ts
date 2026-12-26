export type ApplicationStatus =
  | 'WISHLIST' | 'APPLIED' | 'ONLINE_TEST' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'GHOSTED'

export const STATUSES: ApplicationStatus[] = [
  'WISHLIST', 'APPLIED', 'ONLINE_TEST', 'INTERVIEW', 'OFFER', 'REJECTED', 'GHOSTED',
]

export const STATUS_META: Record<ApplicationStatus, { label: string; color: string; bar: string }> = {
  WISHLIST:    { label: 'Wishlist',    color: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',       bar: 'from-slate-400 to-slate-300' },
  APPLIED:     { label: 'Applied',     color: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',             bar: 'from-sky-500 to-cyan-400' },
  ONLINE_TEST: { label: 'Online Test', color: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',    bar: 'from-violet-500 to-purple-400' },
  INTERVIEW:   { label: 'Interview',   color: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',       bar: 'from-amber-500 to-yellow-400' },
  OFFER:       { label: 'Offer',       color: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', bar: 'from-emerald-500 to-teal-400' },
  REJECTED:    { label: 'Rejected',    color: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',          bar: 'from-rose-500 to-pink-400' },
  GHOSTED:     { label: 'Ghosted',     color: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400',          bar: 'from-zinc-400 to-zinc-300' },
}

export interface User {
  id: number
  fullName: string
  email: string
  targetRole: string | null
  weeklyGoal: number
}

export interface AuthResponse {
  token: string
  user: User
}

export interface JobApplication {
  id: number
  company: string
  role: string
  location: string | null
  jobUrl: string | null
  source: string | null
  salary: string | null
  contactPerson: string | null
  status: ApplicationStatus
  appliedDate: string | null
  followUpDate: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type ApplicationInput = Omit<JobApplication, 'id' | 'createdAt' | 'updatedAt'>

export interface ApplicationStats {
  total: number
  byStatus: Record<ApplicationStatus, number>
  appliedThisWeek: number
  responseRate: number
  activeInterviews: number
  followUpsDue: JobApplication[]
}

export type Category =
  | 'DSA' | 'JAVA' | 'SPRING' | 'DATABASE' | 'SYSTEM_DESIGN' | 'FRONTEND' | 'HR' | 'OTHER'

export const CATEGORIES: Category[] = [
  'DSA', 'JAVA', 'SPRING', 'DATABASE', 'SYSTEM_DESIGN', 'FRONTEND', 'HR', 'OTHER',
]

export const categoryLabel = (c: Category) =>
  c === 'DSA' || c === 'HR' ? c : c.charAt(0) + c.slice(1).toLowerCase().replace('_', ' ')

export interface Question {
  id: number
  category: Category
  question: string
  answer: string | null
  confidence: number
  timesReviewed: number
  lastReviewedAt: string | null
  createdAt: string
}

export interface QuestionInput {
  category: Category
  question: string
  answer: string | null
  confidence?: number
}

export interface PrepStats {
  total: number
  mastered: number
  reviewedToday: number
  averageConfidencePercent: number
  byCategory: Partial<Record<Category, number>>
}

/** Entity -> request body (drops server-managed fields). */
export function toInput(a: JobApplication): ApplicationInput {
  return {
    company: a.company, role: a.role, location: a.location, jobUrl: a.jobUrl, source: a.source,
    salary: a.salary, contactPerson: a.contactPerson, status: a.status, appliedDate: a.appliedDate,
    followUpDate: a.followUpDate, notes: a.notes,
  }
}
