import { useSyncExternalStore } from 'react'
import { PHONE } from './phone'

// From VIC ENP `src/lib/motion.ts`: live, so the acts swap to their still compositions when the OS setting changes.
// Laptops/desktops (!PHONE) keep UI and 3D animations running in tier 1+ even when Windows disables window animations.
export const REDUCE = '(prefers-reduced-motion: reduce)'
export const isReduced = () => PHONE && matchMedia(REDUCE).matches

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
