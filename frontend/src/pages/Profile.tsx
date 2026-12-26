import { motion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { errorMessage } from '../api/client'
import { authApi } from '../api/services'
import { useAuth } from '../auth/AuthContext'
import { Stagger } from '../components/motion'
import { riseItem } from '@/lib/motion-presets'
import { FieldGroup, PageHeader } from '../components/ui'

export default function Profile() {
  const { user, setUser } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [targetRole, setTargetRole] = useState(user?.targetRole ?? '')
  const [weeklyGoal, setWeeklyGoal] = useState(user?.weeklyGoal ?? 10)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      setUser(await authApi.updateMe({ fullName, targetRole: targetRole || null, weeklyGoal }))
      toast.success('Profile saved')
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Stagger>
      <PageHeader title="Profile" subtitle={user?.email} />
      <motion.div variants={riseItem}>
        <Card className="max-w-lg bg-card/80 backdrop-blur-xl">
          <CardHeader>
            <CardTitle>Your job search</CardTitle>
            <CardDescription>Shown on your dashboard and used for your weekly goal ring.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={submit} className="grid gap-5">
              <FieldGroup label="Full name" htmlFor="name">
                <Input id="name" required maxLength={100} value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </FieldGroup>
              <FieldGroup label="Target role" htmlFor="role">
                <Input id="role" maxLength={100} value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Java Backend Developer" />
              </FieldGroup>
              <FieldGroup label={`Weekly application goal: ${weeklyGoal}`} hint="10–15 quality applications per week is a sustainable pace.">
                <Slider className="py-3" min={1} max={50} step={1} value={[weeklyGoal]} onValueChange={([v]) => setWeeklyGoal(v)} />
              </FieldGroup>
              <Button className="justify-self-start" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </Stagger>
  )
}
