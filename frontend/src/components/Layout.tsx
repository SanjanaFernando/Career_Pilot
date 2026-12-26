import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const NAV = [
  { to: '/', label: 'Dashboard', icon: '◧' },
  { to: '/applications', label: 'Applications', icon: '▤' },
  { to: '/prep', label: 'Interview Prep', icon: '✎' },
  { to: '/practice', label: 'Daily Practice', icon: '⚡' },
  { to: '/profile', label: 'Profile', icon: '☺' },
]

export function Logo() {
  return (
    <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      CareerPilot
    </div>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)

  const nav = (
    <nav className="flex flex-col gap-1">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/'}
          onClick={() => setOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
            }`
          }
        >
          <span className="w-5 text-center">{n.icon}</span>
          {n.label}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4 md:flex">
        <div className="space-y-6">
          <Logo />
          {nav}
        </div>
        <UserBox name={user?.fullName} role={user?.targetRole} onLogout={logout} />
      </aside>

      {/* Top bar (mobile) */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white p-4 md:hidden">
        <Logo />
        <button className="btn-secondary px-3" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
      </header>
      {open && (
        <div className="space-y-4 border-b border-slate-200 bg-white p-4 md:hidden">
          {nav}
          <UserBox name={user?.fullName} role={user?.targetRole} onLogout={logout} />
        </div>
      )}

      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function UserBox({ name, role, onLogout }: { name?: string; role?: string | null; onLogout: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-3">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold">{name}</div>
        <div className="truncate text-xs text-slate-500">{role || 'Set your target role'}</div>
      </div>
      <button onClick={onLogout} className="text-xs font-medium text-slate-500 hover:text-rose-600">Logout</button>
    </div>
  )
}
