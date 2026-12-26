import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { applicationsApi, prepApi } from '../api/services'
import { STATUSES, STATUS_META, type ApplicationStats, type PrepStats } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { ErrorBanner, PageHeader, StatCard, StatusBadge } from '../components/ui'
import { daysFromToday, formatDate } from '../utils/date'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Dashboard() {
  const { user } = useAuth()
  const [apps, setApps] = useState<ApplicationStats | null>(null)
  const [prep, setPrep] = useState<PrepStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // The two services are independent – load them in parallel
    Promise.all([applicationsApi.stats(), prepApi.stats()])
      .then(([a, p]) => { setApps(a); setPrep(p) })
      .catch((e) => setError(errorMessage(e)))
  }, [])

  const goal = user?.weeklyGoal ?? 10
  const weekPct = apps ? Math.min(100, Math.round((apps.appliedThisWeek / goal) * 100)) : 0
  const maxStatus = apps ? Math.max(1, ...Object.values(apps.byStatus)) : 1

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user?.fullName.split(' ')[0]} 👋`}
        subtitle={user?.targetRole ? `Hunting for: ${user.targetRole}` : "Here's your job search at a glance."}
        actions={<Link to="/applications?new=1" className="btn-primary">+ Add application</Link>}
      />
      <ErrorBanner message={error} />

      {apps && prep && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Total applications" value={apps.total} hint={`${apps.byStatus.WISHLIST} in wishlist`} />
            <StatCard label="Response rate" value={`${apps.responseRate}%`} hint="Tests, interviews, offers, rejections" />
            <StatCard label="Interviews" value={apps.activeInterviews} hint={`${apps.byStatus.OFFER} offer(s)`} />
            <StatCard label="Questions mastered" value={`${prep.mastered}/${prep.total}`} hint={`${prep.reviewedToday} reviewed today`} />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Weekly goal */}
            <div className="card space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">This week's goal</h3>
                <Link to="/profile" className="text-xs text-indigo-600 hover:underline">Change</Link>
              </div>
              <div className="flex items-end gap-2">
                <span className="text-4xl font-bold">{apps.appliedThisWeek}</span>
                <span className="pb-1 text-slate-500">/ {goal} applications</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div className={`h-full rounded-full transition-all ${weekPct >= 100 ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${weekPct}%` }} />
              </div>
              <p className="text-sm text-slate-500">
                {weekPct >= 100 ? '🎉 Goal reached – great consistency!' : `${goal - apps.appliedThisWeek} more to hit your goal. Consistency beats intensity.`}
              </p>
            </div>

            {/* Pipeline */}
            <div className="card space-y-3 lg:col-span-2">
              <h3 className="font-semibold">Pipeline</h3>
              {STATUSES.map((s) => (
                <div key={s} className="flex items-center gap-3 text-sm">
                  <span className="w-24 shrink-0 text-slate-600">{STATUS_META[s].label}</span>
                  <div className="h-5 flex-1 overflow-hidden rounded bg-slate-100">
                    <div className={`h-full rounded ${STATUS_META[s].bar}`} style={{ width: `${(apps.byStatus[s] / maxStatus) * 100}%` }} />
                  </div>
                  <span className="w-6 text-right font-semibold">{apps.byStatus[s]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Follow-ups */}
            <div className="card">
              <h3 className="mb-3 font-semibold">Follow-ups due</h3>
              {apps.followUpsDue.length === 0 ? (
                <p className="text-sm text-slate-500">Nothing due. You're on top of things ✅</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {apps.followUpsDue.map((a) => {
                    const d = daysFromToday(a.followUpDate!)
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                        <div className="min-w-0">
                          <div className="truncate font-medium">{a.company}</div>
                          <div className="truncate text-xs text-slate-500">{a.role} · <StatusBadge status={a.status} /></div>
                        </div>
                        <span className={`shrink-0 text-xs font-semibold ${d < 0 ? 'text-rose-600' : d === 0 ? 'text-amber-600' : 'text-slate-500'}`}>
                          {d < 0 ? `${-d}d overdue` : d === 0 ? 'Today' : formatDate(a.followUpDate)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {/* Practice CTA */}
            <div className="card flex flex-col justify-between gap-4 bg-gradient-to-br from-indigo-600 to-violet-600 text-white">
              <div>
                <h3 className="font-semibold">Daily interview practice</h3>
                <p className="mt-1 text-sm text-indigo-100">
                  {prep.total === 0
                    ? 'Your question bank is empty. Add the starter pack to begin.'
                    : `5 questions picked for you · average confidence ${prep.averageConfidencePercent}%`}
                </p>
              </div>
              <Link to={prep.total === 0 ? '/prep' : '/practice'} className="btn self-start bg-white text-indigo-700 hover:bg-indigo-50">
                {prep.total === 0 ? 'Set up question bank →' : 'Start practice →'}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
