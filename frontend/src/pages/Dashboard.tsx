import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRightIcon, BellRingIcon, BrainCircuitIcon, BriefcaseIcon, CalendarCheckIcon, CheckIcon, ChevronDownIcon,
  LayersIcon, LightbulbIcon, ListChecksIcon, MessageSquareReplyIcon, PlusIcon, SparklesIcon, TrophyIcon, ZapIcon,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import ReflectiveCard from '@/components/ReflectiveCard'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { errorMessage } from '../api/client'
import { applicationsApi, prepApi } from '../api/services'
import {
  CATEGORIES, STATUSES, STATUS_META, categoryLabel, toInput,
  type ApplicationStats, type JobApplication, type PrepStats,
} from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { AnimatedNumber, BentoCard, RadialProgress, Stagger } from '../components/motion'
import { riseItem, spring } from '@/lib/motion-presets'
import { StatusBadge } from '../components/ui'
import { daysFromToday, formatDate } from '../utils/date'

const TIPS = [
  'Tailor the first 3 lines of your resume to each job description – recruiters skim for ~7 seconds.',
  'Follow up 5–7 days after applying. A short, polite message doubles your chance of a reply.',
  'Ask for referrals: message alumni from your college working at the company on LinkedIn.',
  'Practise “Tell me about yourself” out loud until it fits in 90 seconds.',
  'Keep a GitHub project pinned with a clear README and screenshots – it is your proof of skill.',
  'After every interview, write down the questions you were asked in Interview Prep.',
  'Apply within the first 48 hours of a job being posted – early applicants get more callbacks.',
]

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

function plusDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA') // YYYY-MM-DD in local time
}

export default function Dashboard() {
  const { user } = useAuth()
  const { resolvedTheme } = useTheme()
  const [apps, setApps] = useState<ApplicationStats | null>(null)
  const [prep, setPrep] = useState<PrepStats | null>(null)
  const [today] = useState(() => new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))

  useEffect(() => {
    // Two independent microservices -> call them in parallel
    Promise.all([applicationsApi.stats(), prepApi.stats()])
      .then(([a, p]) => { setApps(a); setPrep(p) })
      .catch((e) => toast.error(errorMessage(e)))
  }, [])

  /** "Done" on a follow-up: push the next reminder one week out. */
  async function markFollowedUp(a: JobApplication) {
    setApps((s) => s && { ...s, followUpsDue: s.followUpsDue.filter((x) => x.id !== a.id) })
    try {
      await applicationsApi.update(a.id, { ...toInput(a), followUpDate: plusDays(7) })
      toast.success(`Nice! Next reminder for ${a.company} in 7 days`)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  if (!apps || !prep) return <DashboardSkeleton />

  const goal = user?.weeklyGoal ?? 10
  const weekPct = Math.round((apps.appliedThisWeek / goal) * 100)

  return (
    <Stagger className="bento">
      {/* 1 ─ Hero */}
      <BentoCard className="col-span-2 md:col-span-4 xl:col-span-4 bg-gradient-to-br from-primary/90 via-violet-600/90 to-sky-500/80 text-white ring-white/10">
        <HeroGlow />
        <div className="flex h-full flex-col justify-between gap-6">
          <div>
            <p className="text-fluid-sm text-white/70">{today}</p>
            <h1 className="mt-1 text-fluid-2xl font-semibold leading-tight tracking-tight">
              {greeting()}, {user?.fullName.split(' ')[0]}
            </h1>
            <p className="mt-2 max-w-xl text-white/80">
              {user?.targetRole ? <>Hunting for <b className="font-semibold text-white">{user.targetRole}</b> roles. </> : null}
              {apps.followUpsDue.length > 0
                ? `You have ${apps.followUpsDue.length} follow-up${apps.followUpsDue.length > 1 ? 's' : ''} waiting today.`
                : 'Inbox zero on follow-ups – keep the momentum going.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="lg" className="bg-white text-primary hover:bg-white/90">
              <Link to="/applications?new=1"><PlusIcon /> Add application</Link>
            </Button>
            <Button asChild size="lg" variant="ghost" className="text-white hover:bg-white/15 hover:text-white">
              <Link to="/practice"><ZapIcon /> Start practice</Link>
            </Button>
          </div>
        </div>
      </BentoCard>

      {/* 2 ─ Weekly goal ring */}
      <BentoCard className="col-span-2 row-span-2 items-center">
        <TileTitle icon={<CalendarCheckIcon />} title="Weekly goal" action={<Link to="/profile" className="text-xs text-primary hover:underline">Edit</Link>} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 py-2">
          <RadialProgress value={weekPct} size={176}>
            <div>
              <div className="text-4xl font-semibold"><AnimatedNumber value={apps.appliedThisWeek} /></div>
              <div className="text-xs text-muted-foreground">of {goal} this week</div>
            </div>
          </RadialProgress>
          <p className="text-center text-sm text-muted-foreground">
            {weekPct >= 100 ? '🎉 Goal smashed. Consistency wins.' : `${goal - apps.appliedThisWeek} more to go – one at a time.`}
          </p>
        </div>
      </BentoCard>

      {/* 3 ─ Stat tiles */}
      <StatTile icon={<BriefcaseIcon />} label="Applications" value={apps.total} hint={`${apps.byStatus.WISHLIST} in wishlist`} tint="text-sky-500 bg-sky-500/10" />
      <StatTile icon={<MessageSquareReplyIcon />} label="Response rate" value={apps.responseRate} suffix="%" hint="Any reply from companies" tint="text-violet-500 bg-violet-500/10" />
      <StatTile icon={<SparklesIcon />} label="Interviews" value={apps.activeInterviews} hint="Currently in progress" tint="text-amber-500 bg-amber-500/10" />
      <StatTile icon={<TrophyIcon />} label="Offers" value={apps.byStatus.OFFER} hint={apps.byStatus.OFFER ? 'Congratulations!' : 'Your first is coming'} tint="text-emerald-500 bg-emerald-500/10" />

      {/* 4 ─ Pipeline */}
      <BentoCard className="col-span-2 row-span-2 md:col-span-2 xl:col-span-3">
        <TileTitle icon={<BriefcaseIcon />} title="Pipeline" action={<Link to="/applications" className="text-xs text-primary hover:underline">Open board</Link>} />
        <Pipeline stats={apps} />
      </BentoCard>

      {/* 5 ─ Follow-ups */}
      <BentoCard className="col-span-2 row-span-2 md:col-span-2 xl:col-span-3">
        <TileTitle icon={<BellRingIcon />} title="Follow-ups due" action={<span className="text-xs text-muted-foreground">overdue & next 2 days</span>} />
        <div className="mt-3 flex-1">
          <AnimatePresence initial={false} mode="popLayout">
            {apps.followUpsDue.length === 0 ? (
              <motion.div key="empty" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={spring}
                className="grid h-full min-h-40 place-items-center text-center text-sm text-muted-foreground">
                <div className="space-y-2">
                  <CheckIcon className="mx-auto size-8 text-emerald-500" />
                  <p>All caught up. Nothing to chase today.</p>
                </div>
              </motion.div>
            ) : apps.followUpsDue.map((a) => {
              const d = daysFromToday(a.followUpDate!)
              return (
                <motion.div key={a.id} layout
                  initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 40, scale: 0.95 }} transition={spring}
                  className="mb-2 flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{a.company}</span>
                      <StatusBadge status={a.status} />
                    </div>
                    <div className="truncate text-xs text-muted-foreground">{a.role}{a.contactPerson ? ` · ${a.contactPerson}` : ''}</div>
                  </div>
                  <span className={cn('shrink-0 text-xs font-medium',
                    d < 0 ? 'text-rose-500' : d === 0 ? 'text-amber-500' : 'text-muted-foreground')}>
                    {d < 0 ? `${-d}d overdue` : d === 0 ? 'Today' : formatDate(a.followUpDate)}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => markFollowedUp(a)}><CheckIcon /> Done</Button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      </BentoCard>

      {/* 6 ─ Practice */}
      <motion.div variants={riseItem} className="col-span-2 min-h-56">
        <ReflectiveCard width="100%" height="100%" radius={16} theme={resolvedTheme === 'light' ? 'light' : 'dark'}
          tiltStrength={6} intro={false}>
          <div className="flex items-center justify-between gap-2 text-sm font-medium text-[var(--rc-muted)] [&_svg]:size-4">
            <span className="flex items-center gap-2"><ZapIcon /> Daily practice</span>
            <span className="flex items-center gap-1.5 text-xs">
              <span className="size-1.5 rounded-full bg-emerald-500" />{prep.reviewedToday} today
            </span>
          </div>
          <div className="mt-auto pt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-semibold"><AnimatedNumber value={prep.mastered} /></span>
              <span className="text-sm text-[var(--rc-muted)]">/ {prep.total} mastered</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--rc-tile-edge)]">
              <motion.div className="h-full rounded-full bg-gradient-to-r from-primary to-sky-400"
                initial={{ width: 0 }} animate={{ width: `${prep.averageConfidencePercent}%` }} transition={{ ...spring, delay: 0.3 }} />
            </div>
            <p className="mt-1.5 text-xs text-[var(--rc-muted)]">Avg. confidence {prep.averageConfidencePercent}%</p>
          </div>
          {prep.total ? (
            <div className="mt-4 flex self-start">
              <Button asChild className="rounded-r-none">
                <Link to="/practice">Practise 5 questions <ArrowRightIcon /></Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button aria-label="More practice modes" className="rounded-l-none border-l border-l-primary-foreground/20 px-2">
                    <ChevronDownIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuItem asChild>
                    <Link to="/practice"><LayersIcon /> Flashcards</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/practice?mode=mcq"><ListChecksIcon /> Try as MCQ</Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Button asChild className="mt-4 self-start">
              <Link to="/prep">Set up question bank <ArrowRightIcon /></Link>
            </Button>
          )}
        </ReflectiveCard>
      </motion.div>

      {/* 7 ─ Prep by category */}
      <BentoCard className="col-span-2">
        <TileTitle icon={<BrainCircuitIcon />} title="Question bank" action={<Link to="/prep" className="text-xs text-primary hover:underline">Manage</Link>} />
        <CategoryCloud stats={prep} />
      </BentoCard>

      {/* 8 ─ Tip of the day */}
      <BentoCard className="col-span-2 md:col-span-4 xl:col-span-2">
        <TipOfTheDay />
      </BentoCard>
    </Stagger>
  )
}

/* ───────────────────────── tiles ───────────────────────── */

function TileTitle({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="flex w-full items-center justify-between gap-2">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground [&_svg]:size-4">{icon}{title}</div>
      {action}
    </div>
  )
}

function StatTile({ icon, label, value, suffix, hint, tint }:
  { icon: ReactNode; label: string; value: number; suffix?: string; hint: string; tint: string }) {
  return (
    <BentoCard className="col-span-1">
      <div className="flex h-full flex-col justify-between gap-3">
        <motion.div whileHover={{ rotate: -8, scale: 1.1 }} transition={spring}
          className={cn('grid size-9 place-items-center rounded-xl [&_svg]:size-4', tint)}>{icon}</motion.div>
        <div>
          <div className="text-fluid-xl font-semibold leading-none"><AnimatedNumber value={value} suffix={suffix} /></div>
          <div className="mt-1.5 text-sm font-medium">{label}</div>
          <div className="text-xs text-muted-foreground">{hint}</div>
        </div>
      </div>
    </BentoCard>
  )
}

function Pipeline({ stats }: { stats: ApplicationStats }) {
  const max = Math.max(1, ...Object.values(stats.byStatus))
  return (
    <div className="mt-4 flex flex-1 flex-col justify-around gap-2.5">
      {STATUSES.map((s, i) => (
        <div key={s} className="flex items-center gap-3 text-sm">
          <span className="w-24 shrink-0 text-muted-foreground">{STATUS_META[s].label}</span>
          <div className="h-6 flex-1 overflow-hidden rounded-lg bg-muted/70">
            <motion.div
              className={cn('h-full rounded-lg bg-gradient-to-r', STATUS_META[s].bar)}
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(stats.byStatus[s] ? 6 : 0, (stats.byStatus[s] / max) * 100)}%` }}
              transition={{ ...spring, delay: 0.15 + i * 0.05 }}
            />
          </div>
          <span className="w-6 text-right font-medium tabular-nums">{stats.byStatus[s]}</span>
        </div>
      ))}
    </div>
  )
}

function CategoryCloud({ stats }: { stats: PrepStats }) {
  const entries = CATEGORIES.map((c) => [c, stats.byCategory[c] ?? 0] as const).filter(([, n]) => n > 0)
  if (entries.length === 0) {
    return <p className="mt-4 text-sm text-muted-foreground">No questions yet. Add the starter pack from Interview Prep.</p>
  }
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {entries.map(([c, n], i) => (
        <motion.span key={c}
          initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }}
          transition={{ ...spring, delay: 0.2 + i * 0.05 }}
          whileHover={{ scale: 1.08 }}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          {categoryLabel(c)} <span className="rounded-full bg-primary/15 px-1.5 tabular-nums">{n}</span>
        </motion.span>
      ))}
    </div>
  )
}

function TipOfTheDay() {
  // A different tip each day
  const [i, setI] = useState(() => Math.floor(Date.now() / 86_400_000) % TIPS.length)
  return (
    <div className="flex h-full flex-col justify-between gap-3">
      <TileTitle icon={<LightbulbIcon />} title="Tip of the day"
        action={<Button variant="ghost" size="xs" onClick={() => setI((i + 1) % TIPS.length)}>Next tip</Button>} />
      <AnimatePresence mode="wait">
        <motion.p key={i}
          initial={{ opacity: 0, y: 10, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
          transition={spring}
          className="text-fluid-lg leading-snug font-medium">
          “{TIPS[i]}”
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

/** Slow floating light blobs inside the hero tile. */
function HeroGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute -inset-5 overflow-hidden">
      <motion.div className="absolute -top-24 -right-16 size-72 rounded-full bg-white/20 blur-3xl"
        animate={{ x: [0, -40, 0], y: [0, 30, 0] }} transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }} />
      <motion.div className="absolute -bottom-28 left-1/3 size-72 rounded-full bg-sky-300/30 blur-3xl"
        animate={{ x: [0, 50, 0], y: [0, -20, 0] }} transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }} />
    </div>
  )
}

function DashboardSkeleton() {
  const spans = ['col-span-2 md:col-span-4', 'col-span-2 row-span-2', 'col-span-1', 'col-span-1', 'col-span-1', 'col-span-1',
    'col-span-2 row-span-2 xl:col-span-3', 'col-span-2 row-span-2 xl:col-span-3']
  return (
    <div className="bento">
      {spans.map((s, i) => <Skeleton key={i} className={cn('rounded-2xl', s)} />)}
    </div>
  )
}
