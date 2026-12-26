import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

/** Renders child routes only when logged in. */
export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) return <div className="grid h-screen place-items-center text-slate-500">Loading…</div>
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
