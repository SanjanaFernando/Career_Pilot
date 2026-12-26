import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { AlarmClockIcon, BriefcaseIcon, ExternalLinkIcon, KanbanIcon, ListIcon, MapPinIcon, PlusIcon, SearchIcon } from 'lucide-react'
import { useCallback, useEffect, useState, type DragEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import { errorMessage } from '../api/client'
import { applicationsApi } from '../api/services'
import { STATUSES, STATUS_META, type ApplicationStatus, type JobApplication } from '../api/types'
import { Stagger } from '../components/motion'
import { riseItem, spring, staggerContainer } from '@/lib/motion-presets'
import { EmptyState, PageHeader, StatusBadge } from '../components/ui'
import { daysFromToday, formatDate } from '../utils/date'
import ApplicationForm from './ApplicationForm'

type View = 'board' | 'list'

function savedView(): View {
  try { return (localStorage.getItem('careerpilot.view') as View) || 'board' } catch { return 'board' }
}

export default function Applications() {
  const [params, setParams] = useSearchParams()
  const [apps, setApps] = useState<JobApplication[] | null>(null)
  const [query, setQuery] = useState('')
  const [view, setView] = useState<View>(savedView)
  const [editing, setEditing] = useState<JobApplication | null>(null)
  const [creating, setCreating] = useState(params.get('new') === '1')

  const load = useCallback(() => {
    applicationsApi.list().then(setApps).catch((e) => { toast.error(errorMessage(e)); setApps([]) })
  }, [])
  useEffect(load, [load])

  function changeView(v: string) {
    setView(v as View)
    try { localStorage.setItem('careerpilot.view', v) } catch { /* private mode */ }
  }

  function closeForm() {
    setCreating(false)
    setEditing(null)
    if (params.has('new')) setParams({})
  }

  // Optimistic update: the card glides to its new column instantly; roll back if the API fails
  async function moveTo(id: number, status: ApplicationStatus) {
    const before = apps
    setApps((list) => list && list.map((a) => (a.id === id ? { ...a, status } : a)))
    try {
      const updated = await applicationsApi.changeStatus(id, status)
      setApps((list) => list && list.map((a) => (a.id === id ? updated : a)))
      if (status === 'OFFER') toast.success('🎉 An offer! Huge congratulations!')
      else if (status === 'INTERVIEW') toast.success('Interview stage – time to practise!')
    } catch (e) {
      setApps(before)
      toast.error(errorMessage(e))
    }
  }

  const q = query.trim().toLowerCase()
  const filtered = (apps ?? []).filter((a) => !q || a.company.toLowerCase().includes(q) || a.role.toLowerCase().includes(q))

  return (
    <Stagger>
      <PageHeader
        title="Applications"
        subtitle="Drag cards between columns to update their status."
        actions={
          <>
            <div className="relative">
              <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="w-56 pl-8" placeholder="Search company or role…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <Tabs value={view} onValueChange={changeView}>
              <TabsList>
                <TabsTrigger value="board"><KanbanIcon /> Board</TabsTrigger>
                <TabsTrigger value="list"><ListIcon /> List</TabsTrigger>
              </TabsList>
            </Tabs>
            <Button onClick={() => setCreating(true)}><PlusIcon /> Add</Button>
          </>
        }
      />

      {apps === null ? (
        <div className="flex gap-4 overflow-hidden">{STATUSES.slice(0, 5).map((s) => <Skeleton key={s} className="h-80 w-64 shrink-0 rounded-2xl" />)}</div>
      ) : apps.length === 0 ? (
        <EmptyState icon={<BriefcaseIcon />} title="No applications yet">
          <p className="max-w-md text-sm text-muted-foreground">
            Add every job you apply for – even the ones you're only considering (use “Wishlist”). CareerPilot reminds you to follow up.
          </p>
          <Button onClick={() => setCreating(true)}><PlusIcon /> Add your first application</Button>
        </EmptyState>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={spring}>
            {view === 'board'
              ? <Board apps={filtered} onOpen={setEditing} onMove={moveTo} />
              : <ListView apps={filtered} onOpen={setEditing} />}
          </motion.div>
        </AnimatePresence>
      )}

      {(creating || editing) && (
        <ApplicationForm initial={editing} onClose={closeForm} onSaved={() => { closeForm(); load() }} />
      )}
    </Stagger>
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
    // LayoutGroup + layoutId on each card = the card animates smoothly from one column to another
    <LayoutGroup>
      <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 md:-mx-8 md:px-8">
        {STATUSES.map((s, i) => {
          const column = apps.filter((a) => a.status === s)
          return (
            <motion.div key={s}
              initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.04 }}
              onDragOver={(e) => { e.preventDefault(); setOver(s) }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => onDrop(e, s)}
              className={cn('flex w-[clamp(15rem,70vw,17rem)] shrink-0 snap-start flex-col rounded-2xl p-2.5 ring-1 backdrop-blur-xl transition-colors',
                over === s ? 'bg-primary/10 ring-primary/40' : 'bg-muted/50 ring-foreground/5')}>
              <div className="mb-2.5 flex items-center justify-between px-1.5 pt-1">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <span className={cn('size-2 rounded-full bg-gradient-to-r', STATUS_META[s].bar)} />
                  {STATUS_META[s].label}
                </span>
                <motion.span key={column.length} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={spring}
                  className="rounded-full bg-background px-2 text-xs font-medium tabular-nums text-muted-foreground">
                  {column.length}
                </motion.span>
              </div>
              <div className="flex min-h-24 flex-col gap-2">
                <AnimatePresence mode="popLayout">
                  {column.map((a) => <Card key={a.id} app={a} onOpen={onOpen} />)}
                </AnimatePresence>
              </div>
            </motion.div>
          )
        })}
      </div>
    </LayoutGroup>
  )
}

function Card({ app, onOpen }: { app: JobApplication; onOpen: (a: JobApplication) => void }) {
  const due = app.followUpDate ? daysFromToday(app.followUpDate) : null
  return (
    <motion.div
      layout
      layoutId={`app-${app.id}`}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -2 }}
      transition={spring}
    >
      {/* Native HTML5 drag & drop lives on the inner element (motion handles the layout animation) */}
      <button
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', String(app.id))}
        onClick={() => onOpen(app)}
        className="w-full cursor-grab rounded-xl bg-card p-3 text-left shadow-sm ring-1 ring-foreground/10 transition hover:shadow-md hover:ring-primary/30 active:cursor-grabbing">
        <div className="font-medium">{app.company}</div>
        <div className="text-sm text-muted-foreground">{app.role}</div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground [&_svg]:size-3">
          {app.location && <span className="inline-flex items-center gap-1"><MapPinIcon />{app.location}</span>}
          {due !== null && (
            <span className={cn('inline-flex items-center gap-1', due < 0 ? 'font-medium text-rose-500' : due <= 2 && 'font-medium text-amber-500')}>
              <AlarmClockIcon />{due < 0 ? `${-due}d overdue` : due === 0 ? 'today' : formatDate(app.followUpDate)}
            </span>
          )}
        </div>
      </button>
    </motion.div>
  )
}

function ListView({ apps, onOpen }: { apps: JobApplication[]; onOpen: (a: JobApplication) => void }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-card/80 ring-1 ring-foreground/10 backdrop-blur-xl">
      <table className="w-full text-sm">
        <thead className="border-b text-left text-xs text-muted-foreground">
          <tr>{['Company', 'Role', 'Status', 'Applied', 'Follow up', 'Source'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
        </thead>
        <motion.tbody variants={staggerContainer} initial="hidden" animate="show">
          {apps.map((a) => (
            <motion.tr key={a.id} variants={riseItem} layout onClick={() => onOpen(a)} className="cursor-pointer border-b last:border-0 hover:bg-muted/50">
              <td className="px-4 py-3 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  {a.company}
                  {a.jobUrl && <a href={a.jobUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-primary"><ExternalLinkIcon className="size-3.5" /></a>}
                </span>
              </td>
              <td className="px-4 py-3">{a.role}</td>
              <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
              <td className="px-4 py-3 tabular-nums">{formatDate(a.appliedDate)}</td>
              <td className="px-4 py-3 tabular-nums">{formatDate(a.followUpDate)}</td>
              <td className="px-4 py-3 text-muted-foreground">{a.source ?? '—'}</td>
            </motion.tr>
          ))}
        </motion.tbody>
      </table>
    </div>
  )
}
