import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Layout'
import { ErrorBanner } from '../components/ui'

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/" replace />

  const isLogin = mode === 'login'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (isLogin) await login(email, password)
      else await register(fullName, email, password)
      navigate('/')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-indigo-600 p-12 text-white lg:flex">
        <div className="text-xl font-bold">CareerPilot</div>
        <div className="space-y-6">
          <h1 className="text-4xl font-bold leading-tight">Your job hunt,<br />organised.</h1>
          <ul className="space-y-3 text-indigo-100">
            <li>✓ Track every application from wishlist to offer</li>
            <li>✓ Never miss a follow-up</li>
            <li>✓ Practise interview questions daily with flashcards</li>
            <li>✓ Hit your weekly application goal</li>
          </ul>
        </div>
        <div className="text-sm text-indigo-200">React · Spring Boot microservices · JWT</div>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <div className="lg:hidden"><Logo /></div>
          <div>
            <h2 className="text-2xl font-bold">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {isLogin ? 'Log in to continue your job search.' : 'It takes 10 seconds. Free forever.'}
            </p>
          </div>
          <ErrorBanner message={error} />
          {!isLogin && (
            <div>
              <label className="label" htmlFor="name">Full name</label>
              <input id="name" className="input" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="password">Password</label>
            <input id="password" type="password" className="input" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <button className="btn-primary w-full" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
          </button>
          <p className="text-center text-sm text-slate-500">
            {isLogin ? "Don't have an account? " : 'Already registered? '}
            <Link className="font-medium text-indigo-600 hover:underline" to={isLogin ? '/register' : '/login'}>
              {isLogin ? 'Sign up' : 'Log in'}
            </Link>
          </p>
        </form>
      </div>
    </div>
  )
}
