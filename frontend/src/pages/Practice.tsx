import { AnimatePresence, motion } from 'motion/react'
import { BrainCircuitIcon, PartyPopperIcon, RotateCcwIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessage } from '../api/client'
import { prepApi } from '../api/services'
import { categoryLabel, type Question } from '../api/types'
import { AnimatedNumber, Stagger } from '../components/motion'
import { spring } from '@/lib/motion-presets'
import { EmptyState, PageHeader } from '../components/ui'

const RATINGS = [
  { v: 1, label: 'No idea', cls: 'bg-rose-500/10 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300' },
  { v: 2, label: 'Shaky', cls: 'bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 dark:text-orange-300' },
  { v: 3, label: 'Okay', cls: 'bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 dark:text-amber-300' },
  { v: 4, label: 'Good', cls: 'bg-lime-500/10 text-lime-700 hover:bg-lime-500/20 dark:text-lime-300' },
  { v: 5, label: 'Nailed it', cls: 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300' },
]

/** Flashcard session: think of your answer, flip the card, rate yourself honestly. */
export default function Practice() {
  const [deck, setDeck] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [scores, setScores] = useState<number[]>([])

  const fetchDeck = () => prepApi.daily(5).then(setDeck).catch((e) => toast.error(errorMessage(e)))

  // Load today's questions once when the page opens
  useEffect(() => { fetchDeck() }, [])

  function restart() {
    setDeck(null)
    setIndex(0)
    setScores([])
    setFlipped(false)
    fetchDeck()
  }

  async function rate(confidence: number) {
    if (!deck) return
    try {
      await prepApi.review(deck[index].id, confidence)
      setScores((s) => [...s, confidence])
      setFlipped(false)
      setIndex((i) => i + 1)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  if (!deck) return <div className="mx-auto max-w-2xl space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-80 rounded-3xl" /></div>

  if (deck.length === 0) {
    return (
      <Stagger>
        <EmptyState icon={<BrainCircuitIcon />} title="Nothing to practise yet">
          <Button asChild><Link to="/prep">Add questions first</Link></Button>
        </EmptyState>
      </Stagger>
    )
  }

  if (index >= deck.length) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    return (
      <Stagger>
        <EmptyState icon={<PartyPopperIcon />} title="Session complete!">
          <p className="text-sm text-muted-foreground">
            You reviewed <b className="text-foreground"><AnimatedNumber value={scores.length} /></b> questions ·
            average confidence <b className="text-foreground">{avg.toFixed(1)}/5</b>
          </p>
          <p className="max-w-sm text-sm text-muted-foreground">Weak questions come back first next time. See you tomorrow!</p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={restart}><RotateCcwIcon /> Practise more</Button>
            <Button asChild><Link to="/">Back to dashboard</Link></Button>
          </div>
        </EmptyState>
      </Stagger>
    )
  }

  const q = deck[index]
  return (
    <Stagger>
      <PageHeader title="Daily Practice" subtitle="Say your answer out loud before flipping – like a real interview." />
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <span className="tabular-nums">{index + 1} / {deck.length}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
            <motion.div className="h-full rounded-full bg-gradient-to-r from-primary to-sky-400"
              animate={{ width: `${(index / deck.length) * 100}%` }} transition={spring} />
          </div>
        </div>

        {/* Each new card slides in; the card itself flips in 3D */}
        <AnimatePresence mode="wait">
          <motion.div key={q.id}
            initial={{ opacity: 0, x: 60, rotate: 3 }} animate={{ opacity: 1, x: 0, rotate: 0 }}
            exit={{ opacity: 0, x: -60, rotate: -3 }} transition={spring}
            className="[perspective:1400px]">
            <motion.div
              onClick={() => setFlipped((f) => !f)}
              animate={{ rotateY: flipped ? 180 : 0 }}
              transition={{ type: 'spring', stiffness: 180, damping: 22 }}
              className="relative min-h-80 cursor-pointer [transform-style:preserve-3d]">
              <CardFace>
                <span className="self-start rounded-md bg-primary/10 px-2 py-0.5 text-xs font-semibold tracking-wide text-primary uppercase">{categoryLabel(q.category)}</span>
                <h2 className="text-fluid-lg leading-snug font-semibold">{q.question}</h2>
                <p className="text-xs text-muted-foreground">Tap the card to reveal your answer</p>
              </CardFace>
              <CardFace back>
                <span className="self-start text-xs font-medium text-muted-foreground">Your answer</span>
                <p className="max-h-60 overflow-y-auto whitespace-pre-wrap">{q.answer || <em className="text-muted-foreground">No saved answer. Add one in Interview Prep.</em>}</p>
                <p className="text-xs text-muted-foreground">Tap to flip back</p>
              </CardFace>
            </motion.div>
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {flipped && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} transition={spring}>
              <p className="mb-2 text-center text-sm text-muted-foreground">How well did you know it?</p>
              <div className="grid grid-cols-5 gap-2">
                {RATINGS.map((r, i) => (
                  <motion.button key={r.v} onClick={() => rate(r.v)}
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
    </Stagger>
  )
}

function CardFace({ back = false, children }: { back?: boolean; children: React.ReactNode }) {
  return (
    <div
      className="absolute inset-0 flex flex-col justify-between gap-4 rounded-3xl bg-card/90 p-8 shadow-xl ring-1 ring-foreground/10 backdrop-blur-xl [backface-visibility:hidden]"
      style={back ? { transform: 'rotateY(180deg)' } : undefined}>
      {children}
    </div>
  )
}
