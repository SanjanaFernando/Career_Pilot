import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { authApi } from '../api/services'
import { useAuth } from '../auth/AuthContext'
import { ErrorBanner, PageHeader } from '../components/ui'

export default function Profile() {
  const { user, setUser } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [targetRole, setTargetRole] = useState(user?.targetRole ?? '')
  const [weeklyGoal, setWeeklyGoal] = useState(user?.weeklyGoal ?? 10)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSaved(false)
    try {
      setUser(await authApi.updateMe({ fullName, targetRole: targetRole || null, weeklyGoal }))
      setSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <>
      <PageHeader title="Profile" subtitle={user?.email} />
      <form onSubmit={submit} className="card max-w-lg space-y-4">
        <ErrorBanner message={error} />
        {saved && <div className="rounded-lg bg-emerald-50 px-4 py-2 text-sm text-emerald-700">Saved ✓</div>}
        <div>
          <label className="label">Full name</label>
          <input className="input" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div>
          <label className="label">Target role</label>
          <input className="input" maxLength={100} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Java Backend Developer" />
        </div>
        <div>
          <label className="label">Weekly application goal: {weeklyGoal}</label>
          <input type="range" min={1} max={50} className="w-full accent-indigo-600" value={weeklyGoal} onChange={(e) => setWeeklyGoal(Number(e.target.value))} />
          <p className="mt-1 text-xs text-slate-400">Tip: 10–15 quality applications per week is a sustainable pace.</p>
        </div>
        <button className="btn-primary">Save changes</button>
      </form>
    </>
  )
}
