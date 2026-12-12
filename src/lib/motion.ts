import { useSyncExternalStore } from 'react'

// From VIC ENP `src/lib/motion.ts`: live, so the acts swap to their still compositions when the OS setting changes.
export const REDUCE = '(prefers-reduced-motion: reduce)'
const reduced = () => matchMedia(REDUCE).matches

export function useReducedMotion() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(REDUCE)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    reduced,
    reduced,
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
