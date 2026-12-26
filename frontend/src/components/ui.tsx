import type { ReactNode } from 'react'
import { STATUS_META, type ApplicationStatus } from '../api/types'

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const m = STATUS_META[status]
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${m.color}`}>{m.label}</span>
}

export function ConfidenceDots({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-0.5" title={`Confidence ${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-2 w-2 rounded-full ${i <= value ? 'bg-indigo-500' : 'bg-slate-200'}`} />
      ))}
    </span>
  )
}

export function StatCard({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="card">
      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-3xl font-bold text-slate-900">{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null
  return <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700">{message}</div>
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-12 text-center">
      <div className="text-lg font-semibold text-slate-700">{title}</div>
      {children}
    </div>
  )
}
