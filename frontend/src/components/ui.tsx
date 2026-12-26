import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { STATUS_META, type ApplicationStatus } from '../api/types'
import { riseItem, spring } from '@/lib/motion-presets'

export function StatusBadge({ status }: { status: ApplicationStatus }) {
  const m = STATUS_META[status]
  return <Badge variant="secondary" className={cn('border-0', m.color)}>{m.label}</Badge>
}

export function ConfidenceDots({ value }: { value: number }) {
  return (
    <span className="inline-flex gap-1" title={`Confidence ${value}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <motion.span
          key={i}
          initial={false}
          animate={{ scale: i <= value ? 1 : 0.75, opacity: i <= value ? 1 : 0.35 }}
          transition={spring}
          className={cn('size-2 rounded-full', i <= value ? 'bg-primary' : 'bg-muted-foreground')}
        />
      ))}
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <motion.div variants={riseItem} className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-fluid-xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </motion.div>
  )
}

export function EmptyState({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <motion.div variants={riseItem}
      className="flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card/60 px-6 py-16 text-center backdrop-blur">
      {icon && (
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          className="grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary [&_svg]:size-7">
          {icon}
        </motion.div>
      )}
      <div className="text-lg font-semibold">{title}</div>
      {children}
    </motion.div>
  )
}

export function FieldGroup({ label, hint, htmlFor, children }: { label: string; hint?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground/80">{hint}</p>}
    </div>
  )
}
