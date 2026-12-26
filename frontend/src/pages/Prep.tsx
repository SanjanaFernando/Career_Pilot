import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { BrainCircuitIcon, ChevronDownIcon, PackagePlusIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon, ZapIcon } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Slider } from '@/components/ui/slider'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { errorMessage } from '../api/client'
import { prepApi } from '../api/services'
import { CATEGORIES, categoryLabel, type Category, type Question, type QuestionInput } from '../api/types'
import { Stagger } from '../components/motion'
import { riseItem, spring } from '@/lib/motion-presets'
import { ConfidenceDots, EmptyState, FieldGroup, PageHeader } from '../components/ui'

export default function Prep() {
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [category, setCategory] = useState<Category | 'ALL'>('ALL')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<number | null>(null)
  const [editing, setEditing] = useState<Question | 'new' | null>(null)

  const load = useCallback(() => {
    prepApi.list().then(setQuestions).catch((e) => { toast.error(errorMessage(e)); setQuestions([]) })
  }, [])
  useEffect(load, [load])

  async function addStarterPack() {
    try {
      const { added } = await prepApi.starterPack()
      if (added) toast.success(`Added ${added} starter questions 🎉`)
      else toast.info('You already have all the starter questions.')
      load()
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const all = questions ?? []
  const q = query.trim().toLowerCase()
  const visible = all
    .filter((x) => category === 'ALL' || x.category === category)
    .filter((x) => !q || x.question.toLowerCase().includes(q))
  const counts = all.reduce<Record<string, number>>((m, x) => ({ ...m, [x.category]: (m[x.category] ?? 0) + 1 }), {})

  return (
    <Stagger>
      <PageHeader
        title="Interview Prep"
        subtitle="Write answers in your own words – that's how they stick."
        actions={
          <>
            <Button variant="outline" onClick={addStarterPack}><PackagePlusIcon /> Starter pack</Button>
            <Button variant="outline" asChild><Link to="/practice"><ZapIcon /> Practise</Link></Button>
            <Button onClick={() => setEditing('new')}><PlusIcon /> Add question</Button>
          </>
        }
      />

      <motion.div variants={riseItem} className="mb-5 flex flex-wrap items-center gap-2">
        {/* Filter chips – the highlight slides to the selected chip */}
        <LayoutGroup id="category-filter">
          {(['ALL', ...CATEGORIES] as const).map((c) => {
            const active = category === c
            return (
              <button key={c} onClick={() => setCategory(c)}
                className={cn('relative rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                  active ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
                {active && <motion.span layoutId="chip" transition={spring} className="absolute inset-0 -z-10 rounded-full bg-primary" />}
                {c === 'ALL' ? `All ${all.length}` : `${categoryLabel(c)} ${counts[c] ?? 0}`}
              </button>
            )
          })}
        </LayoutGroup>
        <div className="relative ml-auto">
          <SearchIcon className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="w-56 pl-8" placeholder="Search questions…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </motion.div>

      {questions === null ? (
        <div className="space-y-2">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : all.length === 0 ? (
        <EmptyState icon={<BrainCircuitIcon />} title="Your question bank is empty">
          <p className="max-w-md text-sm text-muted-foreground">Start with 15 common fresher questions (HR, Java, Spring, DB, DSA), then add the ones you get asked in real interviews.</p>
          <Button onClick={addStarterPack}><PackagePlusIcon /> Add starter pack</Button>
        </EmptyState>
      ) : (
        <motion.div layout className="space-y-2">
          <AnimatePresence initial={false} mode="popLayout">
            {visible.map((x) => {
              const open = expanded === x.id
              return (
                <motion.div key={x.id} layout
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                  transition={spring}
                  className="overflow-hidden rounded-xl bg-card/80 ring-1 ring-foreground/10 backdrop-blur-xl">
                  <motion.button layout="position" className="flex w-full items-start justify-between gap-4 p-4 text-left"
                    onClick={() => setExpanded(open ? null : x.id)}>
                    <div className="flex items-start gap-2">
                      <span className="mt-0.5 shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-primary uppercase">{categoryLabel(x.category)}</span>
                      <span className="font-medium">{x.question}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <ConfidenceDots value={x.confidence} />
                      <motion.span animate={{ rotate: open ? 180 : 0 }} transition={spring}><ChevronDownIcon className="size-4 text-muted-foreground" /></motion.span>
                    </div>
                  </motion.button>
                  {/* Height animates from 0 to "auto" with a spring */}
                  <AnimatePresence initial={false}>
                    {open && (
                      <motion.div key="body"
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={spring}>
                        <div className="border-t px-4 py-3 text-sm">
                          <p className="whitespace-pre-wrap">{x.answer || <em className="text-muted-foreground">No answer yet – write one!</em>}</p>
                          <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                            <span>Reviewed {x.timesReviewed}×</span>
                            <Button variant="ghost" size="xs" onClick={() => setEditing(x)}><PencilIcon /> Edit</Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {editing && (
        <QuestionForm initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </Stagger>
  )
}

function QuestionForm({ initial, onClose, onSaved }: { initial: Question | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<QuestionInput>(
    initial ? { category: initial.category, question: initial.question, answer: initial.answer, confidence: initial.confidence }
            : { category: 'JAVA', question: '', answer: '', confidence: 1 })

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      if (initial) await prepApi.update(initial.id, form)
      else await prepApi.create(form)
      toast.success(initial ? 'Question updated' : 'Question added')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  async function remove() {
    if (!initial || !confirm('Delete this question?')) return
    await prepApi.remove(initial.id)
    toast.success('Question deleted')
    onSaved()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader><DialogTitle>{initial ? 'Edit question' : 'New question'}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldGroup label="Category">
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as Category })}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{categoryLabel(c)}</SelectItem>)}</SelectContent>
              </Select>
            </FieldGroup>
            <FieldGroup label={`Confidence: ${form.confidence ?? 1} / 5`}>
              <Slider className="py-3" min={1} max={5} step={1} value={[form.confidence ?? 1]}
                onValueChange={([v]) => setForm({ ...form, confidence: v })} />
            </FieldGroup>
          </div>
          <FieldGroup label="Question *" htmlFor="question">
            <Textarea id="question" className="min-h-16" required maxLength={1000} value={form.question}
              onChange={(e) => setForm({ ...form, question: e.target.value })} autoFocus />
          </FieldGroup>
          <FieldGroup label="Your answer / notes" htmlFor="answer">
            <Textarea id="answer" className="min-h-40" maxLength={8000} value={form.answer ?? ''}
              onChange={(e) => setForm({ ...form, answer: e.target.value })} />
          </FieldGroup>
          <DialogFooter className="sm:justify-between">
            {initial ? <Button type="button" variant="destructive" onClick={remove}><Trash2Icon /> Delete</Button> : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button>Save</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
