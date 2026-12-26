import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { BellRingIcon, BrainCircuitIcon, InfoIcon, KanbanIcon, TargetIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { errorMessage } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/Layout'
import { AuroraBackground, Stagger } from '../components/motion'
import { riseItem, spring } from '@/lib/motion-presets'
import ThemeToggle from '../components/ThemeToggle'
import { FieldGroup } from '../components/ui'

const FEATURES = [
  { icon: KanbanIcon, text: 'Track every application from wishlist to offer' },
  { icon: BellRingIcon, text: 'Automatic follow-up reminders' },
  { icon: BrainCircuitIcon, text: 'Daily interview practice with flashcards' },
  { icon: TargetIcon, text: 'Hit your weekly application goal' },
]

/** Public demo account (see README). */
const DEMO = { email: 'test@example.com', password: 'secret123' }

export default function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [cardRef, animateCard] = useAnimate<HTMLDivElement>()
  const firstRender = useRef(true)

  /**
   * The card stays mounted (so the inner heading / name-field animations still play) and
   * glides in from the side on every switch: to sign up = left -> right, to log in = right -> left.
   */
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    const from = mode === 'register' ? -80 : 80
    animateCard(cardRef.current, { x: [from, 0], opacity: [0, 1], filter: ['blur(6px)', 'blur(0px)'] }, spring)
  }, [mode, animateCard, cardRef])

  if (user) return <Navigate to="/" replace />
  const isLogin = mode === 'login'

  function fillDemo() {
    setEmail(DEMO.email)
    setPassword(DEMO.password)
    setError(null)
  }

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
    <div className="grid min-h-svh lg:grid-cols-2">
      <AuroraBackground />
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-violet-600 to-sky-500 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <motion.div aria-hidden className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-white/20 blur-3xl"
          animate={{ x: [0, -60, 0], y: [0, 40, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
        <motion.div aria-hidden className="absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-sky-300/30 blur-3xl"
          animate={{ x: [0, 70, 0], y: [0, -30, 0] }} transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }} />
        <div className="relative text-xl font-semibold">CareerPilot</div>
        <Stagger className="relative space-y-8">
          <motion.h1 variants={riseItem} className="text-fluid-2xl leading-tight font-semibold tracking-tight">
            Your job hunt,<br />beautifully organised.
          </motion.h1>
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <motion.li key={text} variants={riseItem} className="flex items-center gap-3 text-white/85">
                <span className="grid size-9 place-items-center rounded-xl bg-white/15 backdrop-blur"><Icon className="size-4" /></span>
                {text}
              </motion.li>
            ))}
          </ul>
        </Stagger>
        <div className="relative text-sm text-white/70">React · Spring Boot microservices · JWT</div>
      </div>

      <div className="relative flex items-center justify-center overflow-x-clip p-6">
        <div className="absolute top-4 right-4"><ThemeToggle /></div>
        <div ref={cardRef} className="w-full max-w-sm space-y-4">
          <motion.form onSubmit={submit} layout transition={spring}
            className="space-y-5 rounded-3xl bg-card/80 p-8 shadow-xl ring-1 ring-foreground/10 backdrop-blur-xl">
            <div className="lg:hidden"><Logo /></div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={mode} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={spring}>
                <h2 className="text-2xl font-semibold tracking-tight">{isLogin ? 'Welcome back' : 'Create your account'}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{isLogin ? 'Log in to continue your job search.' : 'It takes 10 seconds. Free forever.'}</p>
              </motion.div>
            </AnimatePresence>

            <AnimatePresence>
              {error && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto', x: [0, -6, 6, -4, 4, 0] }} exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.4 }}
                  className="overflow-hidden rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {!isLogin && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
                  <FieldGroup label="Full name" htmlFor="name">
                    <Input id="name" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </FieldGroup>
                </motion.div>
              )}
            </AnimatePresence>
            <FieldGroup label="Email" htmlFor="email">
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </FieldGroup>
            <FieldGroup label="Password" htmlFor="password">
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
            </FieldGroup>
            <Button size="lg" className="w-full" disabled={busy}>
              {busy ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              {isLogin ? "Don't have an account? " : 'Already registered? '}
              <Link className="font-medium text-primary hover:underline" to={isLogin ? '/register' : '/login'}>
                {isLogin ? 'Sign up' : 'Log in'}
              </Link>
            </p>
          </motion.form>

          {/* Demo account hint (login only) */}
          <AnimatePresence initial={false}>
            {isLogin && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
                <div role="note" className="flex gap-3 rounded-2xl bg-primary/10 p-4 text-sm ring-1 ring-primary/20 backdrop-blur-xl">
                  <InfoIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <p className="font-medium">Just looking around? Use the demo account.</p>
                    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground">
                      <dt>Email</dt><dd className="truncate font-mono text-foreground">{DEMO.email}</dd>
                      <dt>Password</dt><dd className="font-mono text-foreground">{DEMO.password}</dd>
                    </dl>
                    <Button type="button" variant="outline" size="sm" onClick={fillDemo}>Fill in demo login</Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
