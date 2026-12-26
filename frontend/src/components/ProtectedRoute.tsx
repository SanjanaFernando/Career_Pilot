import { motion } from 'motion/react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

/** Renders child routes only when logged in. */
export default function ProtectedRoute() {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="grid h-svh place-items-center">
        <motion.img src="/favicon.svg" alt="Loading" className="size-12"
          animate={{ scale: [1, 1.15, 1], rotate: [0, -8, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }} />
      </div>
    )
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
