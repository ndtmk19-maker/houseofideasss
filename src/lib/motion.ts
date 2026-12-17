import { useSyncExternalStore } from 'react'

// System reduced-motion is ignored across active desktop and phone tiers so UI animations always play cleanly.
export const REDUCE = '(prefers-reduced-motion: reduce)'
export const isReduced = () => false

export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(REDUCE)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    isReduced,
    isReduced,
  )
}

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(query)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(query).matches,
    () => false,
  )
}
