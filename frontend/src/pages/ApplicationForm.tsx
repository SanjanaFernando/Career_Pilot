import { useState, type FormEvent } from 'react'
import { errorMessage } from '../api/client'
import { applicationsApi } from '../api/services'
import { STATUSES, STATUS_META, type ApplicationInput, type JobApplication } from '../api/types'
import Modal from '../components/Modal'
import { ErrorBanner } from '../components/ui'

const EMPTY: ApplicationInput = {
  company: '', role: '', location: '', jobUrl: '', source: 'LinkedIn', salary: '', contactPerson: '',
  status: 'APPLIED', appliedDate: null, followUpDate: null, notes: '',
}

const SOURCES = ['LinkedIn', 'Naukri', 'Indeed', 'Company website', 'Referral', 'Campus', 'Other']

interface Props {
  initial?: JobApplication | null
  onClose: () => void
  onSaved: () => void
}

export default function ApplicationForm({ initial, onClose, onSaved }: Props) {
  const [form, setForm] = useState<ApplicationInput>(initial ?? EMPTY)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const set = <K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    // Empty strings -> null so the backend can apply its defaults (e.g. auto follow-up date)
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]),
    ) as ApplicationInput
    try {
      if (initial) await applicationsApi.update(initial.id, clean)
      else await applicationsApi.create(clean)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!initial || !confirm(`Delete application to ${initial.company}?`)) return
    await applicationsApi.remove(initial.id)
    onSaved()
  }

  return (
    <Modal title={initial ? 'Edit application' : 'New application'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <ErrorBanner message={error} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company *">
            <input className="input" required maxLength={150} value={form.company} onChange={(e) => set('company', e.target.value)} autoFocus />
          </Field>
          <Field label="Role *">
            <input className="input" required maxLength={150} value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="Java Developer" />
          </Field>
          <Field label="Status">
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value as ApplicationInput['status'])}>
              {STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}
            </select>
          </Field>
          <Field label="Source">
            <select className="input" value={form.source ?? ''} onChange={(e) => set('source', e.target.value)}>
              {SOURCES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </Field>
          <Field label="Applied on">
            <input type="date" className="input" value={form.appliedDate ?? ''} onChange={(e) => set('appliedDate', e.target.value || null)} />
          </Field>
          <Field label="Follow up on" hint="Leave empty: auto-set to +7 days when Applied">
            <input type="date" className="input" value={form.followUpDate ?? ''} onChange={(e) => set('followUpDate', e.target.value || null)} />
          </Field>
          <Field label="Location">
            <input className="input" value={form.location ?? ''} onChange={(e) => set('location', e.target.value)} placeholder="Bengaluru / Remote" />
          </Field>
          <Field label="Salary / CTC">
            <input className="input" value={form.salary ?? ''} onChange={(e) => set('salary', e.target.value)} placeholder="6 LPA" />
          </Field>
          <Field label="Job posting URL">
            <input type="url" className="input" value={form.jobUrl ?? ''} onChange={(e) => set('jobUrl', e.target.value)} placeholder="https://…" />
          </Field>
          <Field label="Contact / recruiter">
            <input className="input" value={form.contactPerson ?? ''} onChange={(e) => set('contactPerson', e.target.value)} />
          </Field>
        </div>
        <Field label="Notes">
          <textarea className="input min-h-24" maxLength={4000} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Interview rounds, questions asked, people you spoke to…" />
        </Field>
        <div className="flex justify-between gap-2 pt-2">
          {initial ? <button type="button" className="btn-danger" onClick={remove}>Delete</button> : <span />}
          <div className="flex gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </div>
      </form>
    </Modal>
  )
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  )
}
