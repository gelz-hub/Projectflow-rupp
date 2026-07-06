/**
 * Framer Motion Animation Presets
 *
 * Philosophy: Fast, Smooth, Responsive, Elegant, Purposeful
 * Inspired by: Apple, Linear, Vercel, Notion, GitHub
 *
 * Target: 200–300ms | Max: 400ms | Ease Out | No bounce/zoom/flip
 */

import type { Variants, Transition } from 'framer-motion'

/** Standard ease-out curve for all transitions */
export const easeOut: Transition['ease'] = [0, 0, 0.2, 1]

/** Page transition: fade + 6px vertical, 250ms */
export const pageTransition: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: easeOut } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: easeOut } },
}

/** Card entrance: fade + 8px vertical, 250ms, stagger 50ms */
export const cardEntrance: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: easeOut, delay: i * 0.05 },
  }),
}

/** Stagger container: 50ms between children */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.02 },
  },
}

/** Simple fade: opacity only, 200ms */
export const fadeSimple: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: easeOut } },
}

/** Fade up: opacity + 6px y, 250ms */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: easeOut } },
}

/** Scale down slightly for press feedback: 150ms */
export const pressScale: Variants = {
  rest: { scale: 1 },
  hover: { scale: 1.02, transition: { duration: 0.15, ease: easeOut } },
  pressed: { scale: 0.98, transition: { duration: 0.1, ease: easeOut } },
}

/** Timeline sequential: 60ms delay per item */
export const timelineItem: Variants = {
  hidden: { opacity: 0, x: -8 },
  visible: (i: number = 0) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 0.25, ease: easeOut, delay: i * 0.06 },
  }),
}

/** Modal: backdrop fade + 10px upward, 200ms */
export const modalBackdrop: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.2, ease: easeOut } },
  exit: { opacity: 0, transition: { duration: 0.15, ease: easeOut } },
}

export const modalContent: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: easeOut } },
  exit: { opacity: 0, y: 6, transition: { duration: 0.15, ease: easeOut } },
}

/** Standard transition for AnimatePresence */
export const standardTransition: Transition = {
  duration: 0.25,
  ease: easeOut,
}

/** Quick transition for things that should feel instant */
export const quickTransition: Transition = {
  duration: 0.15,
  ease: easeOut,
}
