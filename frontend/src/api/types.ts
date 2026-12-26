export type ApplicationStatus =
  | 'WISHLIST' | 'APPLIED' | 'ONLINE_TEST' | 'INTERVIEW' | 'OFFER' | 'REJECTED' | 'GHOSTED'

export const STATUSES: ApplicationStatus[] = [
  'WISHLIST', 'APPLIED', 'ONLINE_TEST', 'INTERVIEW', 'OFFER', 'REJECTED', 'GHOSTED',
]

export const STATUS_META: Record<ApplicationStatus, { label: string; color: string; bar: string }> = {
  WISHLIST:    { label: 'Wishlist',    color: 'bg-slate-100 text-slate-700',     bar: 'bg-slate-400' },
  APPLIED:     { label: 'Applied',     color: 'bg-sky-100 text-sky-700',         bar: 'bg-sky-500' },
  ONLINE_TEST: { label: 'Online Test', color: 'bg-violet-100 text-violet-700',   bar: 'bg-violet-500' },
  INTERVIEW:   { label: 'Interview',   color: 'bg-amber-100 text-amber-800',     bar: 'bg-amber-500' },
  OFFER:       { label: 'Offer',       color: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
  REJECTED:    { label: 'Rejected',    color: 'bg-rose-100 text-rose-700',       bar: 'bg-rose-500' },
  GHOSTED:     { label: 'Ghosted',     color: 'bg-zinc-200 text-zinc-600',       bar: 'bg-zinc-400' },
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
