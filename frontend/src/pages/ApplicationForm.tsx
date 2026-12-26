import { useState, type FormEvent } from 'react'
import { Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { errorMessage } from '../api/client'
import { applicationsApi } from '../api/services'
import { STATUSES, STATUS_META, toInput, type ApplicationInput, type ApplicationStatus, type JobApplication } from '../api/types'
import { FieldGroup } from '../components/ui'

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
  const [form, setForm] = useState<ApplicationInput>(initial ? toInput(initial) : EMPTY)
  const [busy, setBusy] = useState(false)

  const set = <K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    // Empty strings -> null so the backend can apply its defaults (e.g. auto follow-up date)
    const clean = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v === '' ? null : v]),
    ) as ApplicationInput
    try {
      if (initial) await applicationsApi.update(initial.id, clean)
      else await applicationsApi.create(clean)
      toast.success(initial ? 'Application updated' : `Added ${clean.company} – good luck! 🍀`)
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
      setBusy(false)
    }
  }

  async function remove() {
    if (!initial || !confirm(`Delete application to ${initial.company}?`)) return
    try {
      await applicationsApi.remove(initial.id)
      toast.success('Application deleted')
      onSaved()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'Edit application' : 'New application'}</DialogTitle>
          <DialogDescription>Leave “Follow up on” empty – it's set to 7 days after you apply.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FieldGroup label="Company *" htmlFor="company">
              <Input id="company" required maxLength={150} value={form.company} onChange={(e) => set('company', e.target.value)} autoFocus />
            </FieldGroup>
            <FieldGroup label="Role *" htmlFor="role">
              <Input id="role" required maxLength={150} value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="Java Developer" />
            </FieldGroup>
            <FieldGroup label="Status">
              <Select value={form.status} onValueChange={(v) => set('status', v as ApplicationStatus)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_META[s].label}</SelectItem>)}</SelectContent>
              </Select>
            </FieldGroup>
            <FieldGroup label="Source">
              <Select value={form.source ?? 'Other'} onValueChange={(v) => set('source', v)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{SOURCES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </FieldGroup>
            <FieldGroup label="Applied on" htmlFor="applied">
              <Input id="applied" type="date" value={form.appliedDate ?? ''} onChange={(e) => set('appliedDate', e.target.value || null)} />
            </FieldGroup>
            <FieldGroup label="Follow up on" htmlFor="follow">
              <Input id="follow" type="date" value={form.followUpDate ?? ''} onChange={(e) => set('followUpDate', e.target.value || null)} />
            </FieldGroup>
            <FieldGroup label="Location" htmlFor="loc">
              <Input id="loc" value={form.location ?? ''} onChange={(e) => set('location', e.target.value)} placeholder="Bengaluru / Remote" />
            </FieldGroup>
            <FieldGroup label="Salary / CTC" htmlFor="ctc">
              <Input id="ctc" value={form.salary ?? ''} onChange={(e) => set('salary', e.target.value)} placeholder="6 LPA" />
            </FieldGroup>
            <FieldGroup label="Job posting URL" htmlFor="url">
              <Input id="url" type="url" value={form.jobUrl ?? ''} onChange={(e) => set('jobUrl', e.target.value)} placeholder="https://…" />
            </FieldGroup>
            <FieldGroup label="Contact / recruiter" htmlFor="contact">
              <Input id="contact" value={form.contactPerson ?? ''} onChange={(e) => set('contactPerson', e.target.value)} />
            </FieldGroup>
          </div>
          <FieldGroup label="Notes" htmlFor="notes">
            <Textarea id="notes" className="min-h-24" maxLength={4000} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value)}
              placeholder="Interview rounds, questions asked, people you spoke to…" />
          </FieldGroup>
          <DialogFooter className="sm:justify-between">
            {initial ? <Button type="button" variant="destructive" onClick={remove}><Trash2Icon /> Delete</Button> : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button disabled={busy}>{busy ? 'Saving…' : 'Save'}</Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
