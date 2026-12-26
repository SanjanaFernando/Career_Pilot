import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { errorMessage } from '../api/client'
import { prepApi } from '../api/services'
import { CATEGORIES, categoryLabel, type Category, type Question, type QuestionInput } from '../api/types'
import Modal from '../components/Modal'
import { ConfidenceDots, EmptyState, ErrorBanner, PageHeader } from '../components/ui'

export default function Prep() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [loaded, setLoaded] = useState(false)
  const [category, setCategory] = useState<Category | 'ALL'>('ALL')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<number | null>(null)
  const [editing, setEditing] = useState<Question | 'new' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  const load = useCallback(() => {
    prepApi.list()
      .then(setQuestions)
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoaded(true))
  }, [])
  useEffect(load, [load])

  async function addStarterPack() {
    try {
      const { added } = await prepApi.starterPack()
      setInfo(added ? `Added ${added} starter questions 🎉` : 'You already have all starter questions.')
      load()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  const q = query.trim().toLowerCase()
  const visible = questions
    .filter((x) => category === 'ALL' || x.category === category)
    .filter((x) => !q || x.question.toLowerCase().includes(q))

  const counts = questions.reduce<Record<string, number>>((m, x) => ({ ...m, [x.category]: (m[x.category] ?? 0) + 1 }), {})

  return (
    <>
      <PageHeader
        title="Interview Prep"
        subtitle="Write answers in your own words – that's how they stick."
        actions={
          <>
            <button className="btn-secondary" onClick={addStarterPack}>+ Starter pack</button>
            <Link to="/practice" className="btn-secondary">⚡ Practise</Link>
            <button className="btn-primary" onClick={() => setEditing('new')}>+ Add question</button>
          </>
        }
      />
      <ErrorBanner message={error} />
      {info && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700">{info}</div>}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(['ALL', ...CATEGORIES] as const).map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${category === c ? 'bg-indigo-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'}`}>
            {c === 'ALL' ? `All (${questions.length})` : `${categoryLabel(c)} (${counts[c] ?? 0})`}
          </button>
        ))}
        <input className="input ml-auto w-56" placeholder="Search questions…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {loaded && questions.length === 0 ? (
        <EmptyState title="Your question bank is empty">
          <p className="max-w-md text-sm text-slate-500">Start with 15 common fresher questions (HR, Java, Spring, DB, DSA), then add the ones you get asked in real interviews.</p>
          <button className="btn-primary" onClick={addStarterPack}>Add starter pack</button>
        </EmptyState>
      ) : (
        <div className="space-y-2">
          {visible.map((x) => (
            <div key={x.id} className="card p-0">
              <button className="flex w-full items-start justify-between gap-4 p-4 text-left" onClick={() => setExpanded(expanded === x.id ? null : x.id)}>
                <div>
                  <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">{categoryLabel(x.category)}</span>
                  <span className="font-medium">{x.question}</span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <ConfidenceDots value={x.confidence} />
                  <span className="text-slate-400">{expanded === x.id ? '▴' : '▾'}</span>
                </div>
              </button>
              {expanded === x.id && (
                <div className="border-t border-slate-100 px-4 py-3 text-sm">
                  <p className="whitespace-pre-wrap text-slate-700">{x.answer || <em className="text-slate-400">No answer yet – write one!</em>}</p>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>Reviewed {x.timesReviewed}×</span>
                    <button className="font-medium text-indigo-600 hover:underline" onClick={() => setEditing(x)}>Edit</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <QuestionForm initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)} onSaved={() => { setEditing(null); load() }} />
      )}
    </>
  )
}

function QuestionForm({ initial, onClose, onSaved }: { initial: Question | null; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<QuestionInput>(
    initial ? { category: initial.category, question: initial.question, answer: initial.answer, confidence: initial.confidence }
            : { category: 'JAVA', question: '', answer: '', confidence: 1 })
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      if (initial) await prepApi.update(initial.id, form)
      else await prepApi.create(form)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function remove() {
    if (!initial || !confirm('Delete this question?')) return
    await prepApi.remove(initial.id)
    onSaved()
  }

  return (
    <Modal title={initial ? 'Edit question' : 'New question'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Confidence (1–5)</label>
            <input type="range" min={1} max={5} className="w-full accent-indigo-600" value={form.confidence ?? 1}
              onChange={(e) => setForm({ ...form, confidence: Number(e.target.value) })} />
          </div>
        </div>
        <div>
          <label className="label">Question *</label>
          <textarea className="input min-h-16" required maxLength={1000} value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} autoFocus />
        </div>
        <div>
          <label className="label">Your answer / notes</label>
          <textarea className="input min-h-40" maxLength={8000} value={form.answer ?? ''} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
        </div>
        <div className="flex justify-between">
          {initial ? <button type="button" className="btn-danger" onClick={remove}>Delete</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary">Save</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
