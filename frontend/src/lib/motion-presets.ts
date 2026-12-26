import type { Variants } from 'motion/react'

/**
 * One place for animation "physics" so the whole app feels consistent.
 * Springs (instead of fixed durations) are what make motion feel fluid:
 * they keep their velocity when interrupted and settle naturally.
 */
export const spring = { type: 'spring', stiffness: 260, damping: 26, mass: 0.8 } as const
export const softSpring = { type: 'spring', stiffness: 120, damping: 20 } as const

/** Parent: reveals children one after another */
export const staggerContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}

/** Child: rises, un-blurs and fades in */
export const riseItem: Variants = {
  hidden: { opacity: 0, y: 18, filter: 'blur(6px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: spring },
}
