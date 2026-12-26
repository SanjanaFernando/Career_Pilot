import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { prepApi } from '../api/services'
import { categoryLabel, type Question } from '../api/types'
import { EmptyState, ErrorBanner, PageHeader } from '../components/ui'

const RATINGS = [
  { v: 1, label: 'No idea', cls: 'bg-rose-100 text-rose-700 hover:bg-rose-200' },
  { v: 2, label: 'Shaky', cls: 'bg-orange-100 text-orange-700 hover:bg-orange-200' },
  { v: 3, label: 'Okay', cls: 'bg-amber-100 text-amber-800 hover:bg-amber-200' },
  { v: 4, label: 'Good', cls: 'bg-lime-100 text-lime-800 hover:bg-lime-200' },
  { v: 5, label: 'Nailed it', cls: 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' },
]

/** Flashcard session: think of your answer, reveal, rate yourself honestly. */
export default function Practice() {
  const [deck, setDeck] = useState<Question[] | null>(null)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [scores, setScores] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)

  const fetchDeck = () => prepApi.daily(5).then(setDeck).catch((e) => setError(errorMessage(e)))

  // Load today's questions once when the page opens
  useEffect(() => { fetchDeck() }, [])

  function start() {
    setDeck(null)
    setIndex(0)
    setScores([])
    setRevealed(false)
    fetchDeck()
  }

  async function rate(confidence: number) {
    if (!deck) return
    try {
      await prepApi.review(deck[index].id, confidence)
      setScores((s) => [...s, confidence])
      setRevealed(false)
      setIndex((i) => i + 1)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  if (error) return <ErrorBanner message={error} />
  if (!deck) return <div className="text-slate-500">Picking today's questions…</div>

  if (deck.length === 0) {
    return (
      <EmptyState title="Nothing to practise yet">
        <Link to="/prep" className="btn-primary">Add questions first</Link>
      </EmptyState>
    )
  }

  if (index >= deck.length) {
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    return (
      <EmptyState title="Session complete 🎉">
        <p className="text-sm text-slate-500">You reviewed {scores.length} questions · average confidence {avg.toFixed(1)}/5</p>
        <p className="max-w-sm text-sm text-slate-500">Low-confidence questions come back first next time. Come back tomorrow to keep the streak going.</p>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={start}>Practise more</button>
          <Link to="/" className="btn-primary">Back to dashboard</Link>
        </div>
      </EmptyState>
    )
  }

  const q = deck[index]
  return (
    <>
      <PageHeader title="Daily Practice" subtitle="Say your answer out loud before revealing – like a real interview." />
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <span>Question {index + 1} of {deck.length}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-indigo-500 transition-all" style={{ width: `${(index / deck.length) * 100}%` }} />
          </div>
        </div>

        <div className="card min-h-64 space-y-4 p-8">
          <span className="rounded bg-indigo-50 px-2 py-0.5 text-xs font-bold uppercase text-indigo-600">{categoryLabel(q.category)}</span>
          <h2 className="text-xl font-semibold leading-snug text-slate-900">{q.question}</h2>
          {revealed ? (
            <div className="whitespace-pre-wrap border-t border-slate-100 pt-4 text-slate-700">
              {q.answer || <em className="text-slate-400">No saved answer. Add one in Interview Prep.</em>}
            </div>
          ) : (
            <button className="btn-secondary" onClick={() => setRevealed(true)}>Reveal answer</button>
          )}
        </div>

        {revealed && (
          <div>
            <p className="mb-2 text-center text-sm text-slate-500">How well did you know it?</p>
            <div className="grid grid-cols-5 gap-2">
              {RATINGS.map((r) => (
                <button key={r.v} onClick={() => rate(r.v)} className={`rounded-lg px-2 py-3 text-sm font-semibold transition ${r.cls}`}>
                  {r.v}<span className="block text-xs font-normal">{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}
