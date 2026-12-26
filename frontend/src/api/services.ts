import { api } from './client'
import type {
  ApplicationInput, ApplicationStats, ApplicationStatus, AuthResponse, Category,
  JobApplication, PrepStats, Question, QuestionInput, User,
} from './types'

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),
  register: (fullName: string, email: string, password: string) =>
    api.post<AuthResponse>('/auth/register', { fullName, email, password }).then((r) => r.data),
  me: () => api.get<User>('/auth/me').then((r) => r.data),
  updateMe: (data: { fullName: string; targetRole: string | null; weeklyGoal: number }) =>
    api.put<User>('/auth/me', data).then((r) => r.data),
}

export const applicationsApi = {
  list: (params?: { status?: ApplicationStatus; q?: string }) =>
    api.get<JobApplication[]>('/applications', { params }).then((r) => r.data),
  stats: () => api.get<ApplicationStats>('/applications/stats').then((r) => r.data),
  create: (data: ApplicationInput) => api.post<JobApplication>('/applications', data).then((r) => r.data),
  update: (id: number, data: ApplicationInput) =>
    api.put<JobApplication>(`/applications/${id}`, data).then((r) => r.data),
  changeStatus: (id: number, status: ApplicationStatus) =>
    api.patch<JobApplication>(`/applications/${id}/status`, { status }).then((r) => r.data),
  remove: (id: number) => api.delete(`/applications/${id}`),
}

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone

export const prepApi = {
  list: (params?: { category?: Category; q?: string }) =>
    api.get<Question[]>('/prep/questions', { params }).then((r) => r.data),
  create: (data: QuestionInput) => api.post<Question>('/prep/questions', data).then((r) => r.data),
  update: (id: number, data: QuestionInput) =>
    api.put<Question>(`/prep/questions/${id}`, data).then((r) => r.data),
  review: (id: number, confidence: number) =>
    api.post<Question>(`/prep/questions/${id}/review`, { confidence }).then((r) => r.data),
  remove: (id: number) => api.delete(`/prep/questions/${id}`),
  daily: (count = 5) => api.get<Question[]>('/prep/daily', { params: { count } }).then((r) => r.data),
  starterPack: () => api.post<{ added: number }>('/prep/starter-pack').then((r) => r.data),
  stats: () => api.get<PrepStats>('/prep/stats', { params: { tz } }).then((r) => r.data),
}
