import { useCallback, useEffect, useState, type DragEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { applicationsApi } from '../api/services'
import { STATUSES, STATUS_META, type ApplicationStatus, type JobApplication } from '../api/types'
import { EmptyState, ErrorBanner, PageHeader, StatusBadge } from '../components/ui'
import { daysFromToday, formatDate } from '../utils/date'
import ApplicationForm from './ApplicationForm'

type View = 'board' | 'list'

export default function Applications() {
  const [params, setParams] = useSearchParams()
  const [apps, setApps] = useState<JobApplication[]>([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<View>(() => (localStorage.getItem('careerpilot.view') as View) || 'board')
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [creating, setCreating] = useState(params.get('new') === '1')

  const load = useCallback(() => {
    applicationsApi.list()
      .then(setApps)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoaded(true))
  }, [])

  useEffect(load, [load])

  function changeView(v: View) {
    setView(v)
    localStorage.setItem('careerpilot.view', v)
  }

  function closeForm() {
    setCreating(false)
    setEditing(null)
    if (params.has('new')) setParams({})
  }

  // Optimistic update: move the card instantly, roll back if the API fails
  async function moveTo(id: number, status: ApplicationStatus) {
    const before = apps
    setApps((list) => list.map((a) => (a.id === id ? { ...a, status } : a)))
    try {
      const updated = await applicationsApi.changeStatus(id, status)
      setApps((list) => list.map((a) => (a.id === id ? updated : a)))
    } catch (e) {
      setApps(before)
      setError(errorMessage(e))
    }
  }

  const q = query.trim().toLowerCase()
  const filtered = q
    ? apps.filter((a) => a.company.toLowerCase().includes(q) || a.role.toLowerCase().includes(q))
    : apps

  return (
    <>
      <PageHeader
        title="Applications"
        subtitle="Drag cards between columns to update their status."
        actions={
          <>
            <input className="input w-56" placeholder="Search company or role…" value={query} onChange={(e) => setQuery(e.target.value)} />
            <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
              {(['board', 'list'] as View[]).map((v) => (
                <button key={v} onClick={() => changeView(v)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${view === v ? 'bg-indigo-600 text-white' : 'text-slate-600'}`}>
                  {v}
                </button>
              ))}
            </div>
            <button className="btn-primary" onClick={() => setCreating(true)}>+ Add</button>
          </>
        }
      />
      <ErrorBanner message={error} />

      {loaded && apps.length === 0 ? (
        <EmptyState title="No applications yet">
          <p className="max-w-md text-sm text-slate-500">
            Add every job you apply for – even the ones you're only considering (use “Wishlist”).
            CareerPilot will remind you to follow up.
          </p>
          <button className="btn-primary" onClick={() => setCreating(true)}>Add your first application</button>
        </EmptyState>
      ) : view === 'board' ? (
        <Board apps={filtered} onOpen={setEditing} onMove={moveTo} />
      ) : (
        <ListView apps={filtered} onOpen={setEditing} />
      )}

      {(creating || editing) && (
        <ApplicationForm initial={editing} onClose={closeForm} onSaved={() => { closeForm(); load() }} />
      )}
    </>
  )
}

function Board({ apps, onOpen, onMove }: {
  apps: JobApplication[]
  onOpen: (a: JobApplication) => void
  onMove: (id: number, s: ApplicationStatus) => void
}) {
  const [over, setOver] = useState<ApplicationStatus | null>(null)

  function onDrop(e: DragEvent, status: ApplicationStatus) {
    e.preventDefault()
    setOver(null)
    const id = Number(e.dataTransfer.getData('text/plain'))
    const app = apps.find((a) => a.id === id)
    if (app && app.status !== status) onMove(id, status)
  }

  return (
    <div className="-mx-4 flex gap-4 overflow-x-auto px-4 pb-4">
      {STATUSES.map((s) => {
        const column = apps.filter((a) => a.status === s)
        return (
          <div key={s}
            onDragOver={(e) => { e.preventDefault(); setOver(s) }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => onDrop(e, s)}
            className={`flex w-64 shrink-0 flex-col rounded-xl p-3 transition ${over === s ? 'bg-indigo-100' : 'bg-slate-100'}`}>
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-sm font-semibold text-slate-700">{STATUS_META[s].label}</span>
              <span className="rounded-full bg-white px-2 text-xs font-semibold text-slate-500">{column.length}</span>
            </div>
            <div className="flex min-h-20 flex-col gap-2">
              {column.map((a) => <Card key={a.id} app={a} onOpen={onOpen} />)}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Card({ app, onOpen }: { app: JobApplication; onOpen: (a: JobApplication) => void }) {
  const due = app.followUpDate ? daysFromToday(app.followUpDate) : null
  return (
    <button
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/plain', String(app.id))}
      onClick={() => onOpen(app)}
      className="cursor-grab rounded-lg border border-slate-200 bg-white p-3 text-left shadow-sm transition hover:border-indigo-300 hover:shadow active:cursor-grabbing">
      <div className="font-semibold text-slate-900">{app.company}</div>
      <div className="text-sm text-slate-600">{app.role}</div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        {app.location && <span>📍 {app.location}</span>}
        {due !== null && (
          <span className={due < 0 ? 'font-semibold text-rose-600' : due <= 2 ? 'font-semibold text-amber-600' : ''}>
            ⏰ {due < 0 ? `${-due}d overdue` : due === 0 ? 'follow up today' : formatDate(app.followUpDate)}
          </span>
        )}
      </div>
    </button>
  )
}

function ListView({ apps, onOpen }: { apps: JobApplication[]; onOpen: (a: JobApplication) => void }) {
  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-3">Company</th>
            <th className="px-4 py-3">Role</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Applied</th>
            <th className="px-4 py-3">Follow up</th>
            <th className="px-4 py-3">Source</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {apps.map((a) => (
            <tr key={a.id} onClick={() => onOpen(a)} className="cursor-pointer hover:bg-slate-50">
              <td className="px-4 py-3 font-medium">
                {a.company}
                {a.jobUrl && <a href={a.jobUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="ml-2 text-indigo-500">↗</a>}
              </td>
              <td className="px-4 py-3">{a.role}</td>
              <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              <td className="px-4 py-3">{formatDate(a.appliedDate)}</td>
              <td className="px-4 py-3">{formatDate(a.followUpDate)}</td>
              <td className="px-4 py-3 text-slate-500">{a.source ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
