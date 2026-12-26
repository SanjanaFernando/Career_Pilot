import { AnimatePresence, motion } from 'motion/react'
import { BrainCircuitIcon, BriefcaseIcon, LayoutDashboardIcon, LogOutIcon, MenuIcon, UserIcon, ZapIcon } from 'lucide-react'
import { Suspense, useState } from 'react'
import { NavLink, useLocation, useOutlet } from 'react-router-dom'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useAuth } from '../auth/AuthContext'
import { AuroraBackground } from './motion'
import { spring } from '@/lib/motion-presets'
import ThemeToggle from './ThemeToggle'

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboardIcon },
  { to: '/applications', label: 'Applications', icon: BriefcaseIcon },
  { to: '/prep', label: 'Interview Prep', icon: BrainCircuitIcon },
  { to: '/practice', label: 'Daily Practice', icon: ZapIcon },
  { to: '/profile', label: 'Profile', icon: UserIcon },
]

export function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <motion.img src="/favicon.svg" alt="" className="size-8" whileHover={{ rotate: -12, scale: 1.1 }} transition={spring} />
      CareerPilot
    </div>
  )
}

function Nav({ onNavigate, id }: { onNavigate?: () => void; id: string }) {
  const { pathname } = useLocation()
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ to, label, icon: Icon }) => {
        const active = to === '/' ? pathname === '/' : pathname.startsWith(to)
        return (
          <NavLink key={to} to={to} onClick={onNavigate}
            className={cn('relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              active ? 'text-primary' : 'text-muted-foreground hover:text-foreground')}>
            {/* The pill slides between items thanks to a shared layoutId */}
            {active && (
              <motion.span layoutId={`nav-pill-${id}`} transition={spring}
                className="absolute inset-0 -z-10 rounded-xl bg-primary/10 ring-1 ring-primary/20" />
            )}
            <Icon className="size-4" />
            {label}
          </NavLink>
        )
      })}
    </nav>
  )
}

/** Keeps the *old* page rendered while it animates out. */
function FrozenOutlet() {
  const outlet = useOutlet()
  const [frozen] = useState(outlet)
  return frozen
}

export default function Layout() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)
  const initials = (user?.fullName ?? '?').split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()

  const userBox = (
    <div className="flex items-center gap-3 rounded-xl bg-muted/60 p-2.5">
      <Avatar><AvatarFallback className="bg-primary/15 text-primary">{initials}</AvatarFallback></Avatar>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium">{user?.fullName}</div>
        <div className="truncate text-xs text-muted-foreground">{user?.targetRole || 'Set your target role'}</div>
      </div>
      <Button variant="ghost" size="icon-sm" onClick={logout} aria-label="Log out"><LogOutIcon /></Button>
    </div>
  )

  return (
    <div className="min-h-svh md:flex">
      <AuroraBackground />

      <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col justify-between border-r bg-background/60 p-4 backdrop-blur-xl md:flex">
        <div className="space-y-8">
          <div className="flex items-center justify-between"><Logo /><ThemeToggle /></div>
          <Nav id="desktop" />
        </div>
        {userBox}
      </aside>

      <header className="sticky top-0 z-40 flex items-center justify-between border-b bg-background/70 px-4 py-3 backdrop-blur-xl md:hidden">
        <Logo />
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" aria-label="Menu"><MenuIcon /></Button></SheetTrigger>
            <SheetContent side="left" className="flex flex-col justify-between p-4">
              <div className="space-y-8">
                <SheetTitle asChild><div><Logo /></div></SheetTitle>
                <Nav id="mobile" onNavigate={() => setOpen(false)} />
              </div>
              {userBox}
            </SheetContent>
          </Sheet>
        </div>
      </header>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-7xl">
          {/* Page transition: old page fades/blur out, new page springs in */}
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 12, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -8, filter: 'blur(6px)' }}
              transition={{ ...spring, opacity: { duration: 0.2 } }}
            >
              {/* Lazy pages load here – only the content area waits, the sidebar stays */}
              <Suspense fallback={<Skeleton className="h-[60svh] rounded-2xl" />}>
                <FrozenOutlet />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  )
}
