import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowRightIcon, BrainCircuitIcon, CheckIcon, ChevronDownIcon, LayersIcon, ListChecksIcon,
  PartyPopperIcon, RotateCcwIcon, XIcon,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTheme } from 'next-themes'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import ReflectiveCard from '@/components/ReflectiveCard'
import { cn } from '@/lib/utils'
import { errorMessage } from '../api/client'
import { prepApi } from '../api/services'
import { categoryLabel, type Question } from '../api/types'
import { AnimatedNumber, Stagger } from '../components/motion'
import { spring } from '@/lib/motion-presets'
import { EmptyState, PageHeader } from '../components/ui'

type Mode = 'flashcards' | 'mcq'

const SESSION_SIZE = 5
const OPTION_COUNT = 4
const LETTERS = ['A', 'B', 'C', 'D']

const RATINGS = [
  { v: 1, label: 'No idea', cls: 'bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300' },
  { v: 2, label: 'Shaky', cls: 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-300' },
  { v: 3, label: 'Okay', cls: 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-300' },
  { v: 4, label: 'Good', cls: 'bg-lime-500/10 text-lime-700 hover:bg-lime-500/20 dark:text-lime-300' },
  { v: 5, label: 'Nailed it', cls: 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300' },
]

const hasAnswer = (q: Question) => !!q.answer?.trim()

function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Correct answer + up to 3 wrong ones, preferring answers from the same category so they look plausible. */
function buildOptions(q: Question, pool: Question[]) {
  const others = pool.filter((p) => p.id !== q.id && hasAnswer(p) && p.answer!.trim() !== q.answer!.trim())
  const sameCat = shuffle(others.filter((p) => p.category === q.category))
  const otherCat = shuffle(others.filter((p) => p.category !== q.category))
  const distractors = [...sameCat, ...otherCat].slice(0, OPTION_COUNT - 1)
  return shuffle([
    { id: q.id, text: q.answer!.trim(), correct: true },
    ...distractors.map((d) => ({ id: d.id, text: d.answer!.trim(), correct: false })),
  ])
}

/** Daily practice: flip flashcards and rate yourself, or answer the same questions as multiple choice. */
export default function Practice() {
  const [params, setParams] = useSearchParams()
  const mode: Mode = params.get('mode') === 'mcq' ? 'mcq' : 'flashcards'
  const { resolvedTheme } = useTheme()
  const cardTheme = resolvedTheme === 'light' ? 'light' : 'dark'

  const [deck, setDeck] = useState<Question[] | null>(null)
  const [pool, setPool] = useState<Question[]>([])
  const [index, setIndex] = useState(0)
  const [scores, setScores] = useState<number[]>([])
  const [correct, setCorrect] = useState(0)

  const load = useCallback(() => {
    setDeck(null)
    setIndex(0)
    setScores([])
    setCorrect(0)
    if (mode === 'flashcards') {
      prepApi.daily(SESSION_SIZE).then(setDeck).catch((e) => toast.error(errorMessage(e)))
      return
    }
    // MCQ needs saved answers: one to be correct, others from the bank as distractors
    Promise.all([prepApi.daily(SESSION_SIZE * 3), prepApi.list()])
      .then(([daily, all]) => {
        setPool(all)
        setDeck(daily.filter(hasAnswer).slice(0, SESSION_SIZE))
      })
      .catch((e) => toast.error(errorMessage(e)))
  }, [mode])

  useEffect(() => { load() }, [load])

  function setMode(next: string) {
    if (next === mode) return
    setParams(next === 'mcq' ? { mode: 'mcq' } : {}, { replace: true })
  }

  async function record(confidence: number, wasCorrect?: boolean) {
    if (!deck) return
    try {
      await prepApi.review(deck[index].id, confidence)
      setScores((s) => [...s, confidence])
      if (wasCorrect) setCorrect((c) => c + 1)
      setIndex((i) => i + 1)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  const header = (
    <PageHeader
      title="Daily Practice"
      subtitle={mode === 'mcq'
        ? 'Pick the answer that matches the question – your saved answers become the options.'
        : 'Say your answer out loud before flipping – like a real interview.'}
      actions={<ModeMenu mode={mode} onChange={setMode} />}
    />
  )

  if (!deck) return <div className="mx-auto max-w-2xl space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-80 rounded-3xl" /></div>

  const enoughForMcq = pool.filter(hasAnswer).length >= 2
  if (deck.length === 0 || (mode === 'mcq' && !enoughForMcq)) {
    return (
      <Stagger>
        {header}
        <EmptyState icon={<BrainCircuitIcon />} title={mode === 'mcq' ? 'Not enough answers for MCQ' : 'Nothing to practise yet'}>
          {mode === 'mcq' && (
            <p className="max-w-sm text-sm text-muted-foreground">
              MCQ mode needs at least two questions with saved answers. Add answers in Interview Prep, or use flashcards.
            </p>
          )}
          <div className="flex gap-2">
            {mode === 'mcq' && <Button variant="outline" onClick={() => setMode('flashcards')}><LayersIcon /> Use flashcards</Button>}
            <Button asChild><Link to="/prep">{mode === 'mcq' ? 'Add answers' : 'Add questions first'}</Link></Button>
          </div>
        </EmptyState>
      </Stagger>
    )
  }

  if (index >= deck.length) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    return (
      <Stagger>
        <EmptyState icon={<PartyPopperIcon />} title="Session complete!">
          {mode === 'mcq' ? (
            <p className="text-sm text-muted-foreground">
              You got <b className="text-foreground"><AnimatedNumber value={correct} /> / {scores.length}</b> right
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              You reviewed <b className="text-foreground"><AnimatedNumber value={scores.length} /></b> questions ·
              average confidence <b className="text-foreground">{avg.toFixed(1)}/5</b>
            </p>
          )}
          <p className="max-w-sm text-sm text-muted-foreground">Weak questions come back first next time. See you tomorrow!</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={load}><RotateCcwIcon /> Practise more</Button>
            <Button variant="outline" onClick={() => setMode(mode === 'mcq' ? 'flashcards' : 'mcq')}>
              {mode === 'mcq' ? <><LayersIcon /> Try flashcards</> : <><ListChecksIcon /> Try as MCQ</>}
            </Button>
            <Button asChild><Link to="/">Back to dashboard</Link></Button>
          </div>
        </EmptyState>
      </Stagger>
    )
  }

  const q = deck[index]
  return (
    <Stagger>
      {header}
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular-nums">{index + 1} / {deck.length}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-primary to-sky-400"
              animate={{ width: `${(index / deck.length) * 100}%` }} transition={spring} />
          </div>
          {mode === 'mcq' && <span className="tabular-nums">{correct} correct</span>}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={`${mode}-${q.id}`}
            initial={{ opacity: 0, x: 60, rotate: 3 }} animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: -60, rotate: -3 }} transition={spring}>
            {mode === 'mcq'
              ? <McqQuestion q={q} pool={pool} theme={cardTheme} onDone={record} />
              : <Flashcard q={q} theme={cardTheme} onRate={(v) => record(v)} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </Stagger>
  )
}

/* ───────────────────────── mode picker ───────────────────────── */

function ModeMenu({ mode, onChange }: { mode: Mode; onChange: (m: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          {mode === 'mcq' ? <ListChecksIcon /> : <LayersIcon />}
          {mode === 'mcq' ? 'MCQ' : 'Flashcards'}
          <ChevronDownIcon className="opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel>Practice mode</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={mode} onValueChange={onChange}>
          <DropdownMenuRadioItem value="flashcards"><LayersIcon /> Flashcards</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="mcq"><ListChecksIcon /> Try as MCQ</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ───────────────────────── flashcards ───────────────────────── */

function Flashcard({ q, theme, onRate }: { q: Question; theme: 'light' | 'dark'; onRate: (v: number) => void }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <div className="space-y-5">
      <div className="[perspective:1400px]">
        <motion.div
          onClick={() => setFlipped((f) => !f)}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 180, damping: 22 }}
          className="relative h-80 cursor-pointer [transform-style:preserve-3d]">
          <CardFace theme={theme}>
            <CategoryChip q={q} />
            <h2 className="text-fluid-lg leading-snug font-semibold">{q.question}</h2>
            <p className="text-xs text-[var(--rc-muted)]">Tap the card to reveal your answer</p>
          </CardFace>
          <CardFace theme={theme} back>
            <span className="self-start text-xs font-medium text-[var(--rc-muted)]">Your answer</span>
            <p className="max-h-52 overflow-y-auto whitespace-pre-wrap">
              {q.answer || <em className="text-[var(--rc-muted)]">No saved answer. Add one in Interview Prep.</em>}
            </p>
            <p className="text-xs text-[var(--rc-muted)]">Tap to flip back</p>
          </CardFace>
        </motion.div>
      </div>

      <AnimatePresence>
        {flipped && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={spring}>
            <p className="mb-2 text-center text-sm text-muted-foreground">How well did you know it?</p>
            <div className="grid grid-cols-5 gap-2">
              {RATINGS.map((r, i) => (
                <motion.button key={r.v} onClick={() => onRate(r.v)}
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...spring, delay: i * 0.04 }}
                  whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }}
                  className={`rounded-xl px-2 py-3 text-sm font-semibold transition-colors ${r.cls}`}>
                  {r.v}<span className="block text-xs font-normal">{r.label}</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function CardFace({ back = false, theme, children }: { back?: boolean; theme: 'light' | 'dark'; children: ReactNode }) {
  return (
    <div className="absolute inset-0 [backface-visibility:hidden]" style={back ? { transform: 'rotateY(180deg)' } : undefined}>
      <ReflectiveCard width="100%" height="100%" radius={24} theme={theme} tiltStrength={8} intro={!back}>
        <div className="flex h-full flex-col justify-between gap-4 p-2 sm:p-4">{children}</div>
      </ReflectiveCard>
    </div>
  )
}

function CategoryChip({ q }: { q: Question }) {
  return (
    <span className="self-start rounded-md bg-primary/15 px-2 py-0.5 text-xs font-semibold tracking-wide text-primary uppercase">
      {categoryLabel(q.category)}
    </span>
  )
}

/* ───────────────────────── MCQ ───────────────────────── */

function McqQuestion({ q, pool, theme, onDone }:
  { q: Question; pool: Question[]; theme: 'light' | 'dark'; onDone: (confidence: number, correct: boolean) => void }) {
  // Shuffle once per question, not on every render
  const options = useMemo(() => buildOptions(q, pool), [q, pool])
  const [picked, setPicked] = useState<number | null>(null)
  const answered = picked !== null
  const wasCorrect = answered && options.find((o) => o.id === picked)?.correct === true

  return (
    <div className="space-y-4">
      <ReflectiveCard width="100%" height={220} radius={24} theme={theme} tiltStrength={8}>
        <div className="flex h-full flex-col justify-between gap-4 p-2 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <CategoryChip q={q} />
            <span className="text-xs text-[var(--rc-muted)]">Choose one</span>
          </div>
          <h2 className="text-fluid-lg leading-snug font-semibold">{q.question}</h2>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p key={answered ? (wasCorrect ? 'y' : 'n') : 'idle'}
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className={cn('flex items-center gap-1.5 text-sm font-medium [&_svg]:size-4',
                !answered && 'text-[var(--rc-muted)] font-normal text-xs',
                answered && (wasCorrect ? 'text-emerald-500' : 'text-rose-500'))}>
              {!answered ? 'Read every option before you pick'
                : wasCorrect ? <><CheckIcon /> Correct – nice!</> : <><XIcon /> Not quite – the right answer is highlighted</>}
            </motion.p>
          </AnimatePresence>
        </div>
      </ReflectiveCard>

      <div className="grid gap-2" role="radiogroup" aria-label="Answer options">
        {options.map((o, i) => {
          const isPicked = picked === o.id
          const state = !answered ? 'idle' : o.correct ? 'correct' : isPicked ? 'wrong' : 'dim'
          return (
            <motion.button key={o.id} type="button" role="radio" aria-checked={isPicked} disabled={answered}
              onClick={() => setPicked(o.id)}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: state === 'dim' ? 0.55 : 1, y: 0 }}
              transition={{ ...spring, delay: i * 0.04 }}
              whileHover={!answered ? { y: -2 } : undefined} whileTap={!answered ? { scale: 0.98 } : undefined}
              className={cn(
                'flex w-full items-start gap-3 rounded-xl p-3 text-left text-sm ring-1 transition-colors',
                state === 'idle' && 'bg-card/80 ring-foreground/10 hover:bg-accent',
                state === 'correct' && 'bg-emerald-500/10 ring-emerald-500/50',
                state === 'wrong' && 'bg-rose-500/10 ring-rose-500/50',
                state === 'dim' && 'bg-card/60 ring-foreground/5',
              )}>
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-md text-xs font-semibold [&_svg]:size-3.5',
                state === 'correct' ? 'bg-emerald-500 text-white'
                  : state === 'wrong' ? 'bg-rose-500 text-white' : 'bg-muted text-muted-foreground')}>
                {state === 'correct' ? <CheckIcon /> : state === 'wrong' ? <XIcon /> : LETTERS[i]}
              </span>
              <span className={cn('min-w-0 whitespace-pre-wrap', !(answered && o.correct) && 'line-clamp-3')}>{o.text}</span>
            </motion.button>
          )
        })}
      </div>

      <AnimatePresence>
        {answered && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={spring}
            className="flex justify-end">
            {/* Right → counts as "Good" (4), wrong → "No idea" (1), so spaced repetition still works */}
            <Button onClick={() => onDone(wasCorrect ? 4 : 1, wasCorrect)}>Next question <ArrowRightIcon /></Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
