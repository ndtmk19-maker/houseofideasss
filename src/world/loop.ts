import { world } from './store'

export type Loop = 'always' | 'never'

/**
 * The world's render loop. Ported from VIC ENP `src/world/loop.ts`: stopped while nothing it draws would be seen (the
 * tab hidden, an opaque act over the whole screen, a page that wants a still background) and started again the moment it would.
 */
export function watchLoop(doc: Document, set: (loop: Loop) => void) {
  let now: Loop = 'always'
  const check = () => {
    const next: Loop = world.covered || world.frozen || doc.visibilityState === 'hidden' ? 'never' : 'always'
    if (next === now) return
    now = next
    set(next)
  }
  world.listeners.add(check)
  doc.addEventListener('visibilitychange', check)
  check()
  return () => {
    world.listeners.delete(check)
    doc.removeEventListener('visibilitychange', check)
  }
}
