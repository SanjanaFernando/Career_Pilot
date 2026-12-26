import { animate, motion, useInView, useMotionTemplate, useMotionValue, type HTMLMotionProps } from 'motion/react'
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { riseItem, softSpring, spring, staggerContainer } from '@/lib/motion-presets'
import { cn } from '@/lib/utils'

export function Stagger({ className, children, ...rest }: HTMLMotionProps<'div'>) {
  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  )
}

/**
 * A bento tile: staggered entrance, lifts on hover, and a soft spotlight follows the cursor.
 */
export function BentoCard({ className, children, spotlight = true, ...rest }:
  HTMLMotionProps<'div'> & { spotlight?: boolean }) {
  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const background = useMotionTemplate`radial-gradient(320px circle at ${x}px ${y}px, color-mix(in oklch, var(--primary) 14%, transparent), transparent 70%)`

  function onMove(e: MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    x.set(e.clientX - r.left)
    y.set(e.clientY - r.top)
  }

  return (
    <motion.div
      variants={riseItem}
      whileHover={{ y: -4 }}
      transition={spring}
      onMouseMove={spotlight ? onMove : undefined}
      onMouseLeave={() => { x.set(-200); y.set(-200) }}
      className={cn(
        'group relative overflow-hidden rounded-2xl bg-card/80 p-5 text-card-foreground ring-1 ring-foreground/10 backdrop-blur-xl',
        'shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-12px_rgb(0_0_0/0.12)] hover:shadow-[0_2px_4px_rgb(0_0_0/0.04),0_20px_40px_-16px_rgb(0_0_0/0.2)]',
        'transition-shadow duration-300',
        className,
      )}
      {...rest}
    >
      {spotlight && <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background }} />}
      <div className="relative flex h-full flex-col">{children as ReactNode}</div>
    </motion.div>
  )
}

/** Counts up from 0 to `value` with a spring when it scrolls into view. */
export function AnimatedNumber({ value, suffix = '', className }: { value: number; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    const controls = animate(0, value, { ...softSpring, onUpdate: (v) => setDisplay(Math.round(v)) })
    return () => controls.stop()
  }, [inView, value])

  return <span ref={ref} className={cn('tabular-nums', className)}>{display}{suffix}</span>
}

/** Circular progress ring whose stroke draws itself in. */
export function RadialProgress({ value, size = 160, stroke = 14, children }:
  { value: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const pct = Math.max(0, Math.min(100, value)) / 100
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          stroke="url(#ring-gradient)"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: pct }}
          transition={{ ...softSpring, delay: 0.2 }}
        />
        <defs>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="oklch(0.62 0.22 278)" />
            <stop offset="100%" stopColor="oklch(0.72 0.17 200)" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}

/** The drifting colour blobs behind every page. */
export function AuroraBackground() {
  return (
    <div className="aurora-bg" aria-hidden>
      <span className="-top-40 -left-32 h-[32rem] w-[32rem] bg-violet-400 dark:bg-violet-700" />
      <span className="top-1/3 -right-40 h-[28rem] w-[28rem] bg-sky-300 [animation-delay:-6s] dark:bg-sky-800" />
      <span className="-bottom-48 left-1/4 h-[30rem] w-[30rem] bg-fuchsia-300 [animation-delay:-12s] dark:bg-fuchsia-900" />
    </div>
  )
}
