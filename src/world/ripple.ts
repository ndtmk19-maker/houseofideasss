// The tap ripple on phones and the confirmation wave. Ported from VIC ENP `src/world/ripple.ts`: the listeners are
// passive and only watch, so a tap never blocks a link or a button, and scrolling is untouched.

const STILL = 10 // px a tap may wander
const SHORT = 300 // ms a tap may last

/** Calls `onTap` with the client px of each short, still one-finger touch. Mice, pinches, scrolls and holds are not taps. */
export function watchTaps(target: EventTarget, onTap: (x: number, y: number) => void, reduce: () => boolean = () => false) {
  let down: { id: number; x: number; y: number; t: number } | null = null
  const fingers = new Set<number>()
  const start = (e: Event) => {
    const p = e as PointerEvent
    if (p.pointerType !== 'touch') return
    if (p.isPrimary) fingers.clear()
    fingers.add(p.pointerId)
    down = fingers.size === 1 ? { id: p.pointerId, x: p.clientX, y: p.clientY, t: p.timeStamp } : null
  }
  const end = (e: Event) => {
    const p = e as PointerEvent
    if (p.pointerType !== 'touch') return
    fingers.delete(p.pointerId)
    const d = down
    down = null
    if (e.type !== 'pointerup' || !d || d.id !== p.pointerId || reduce()) return
    if (p.timeStamp - d.t <= SHORT && Math.hypot(p.clientX - d.x, p.clientY - d.y) <= STILL) onTap(d.x, d.y)
  }
  const o = { passive: true }
  target.addEventListener('pointerdown', start, o)
  target.addEventListener('pointerup', end, o)
  target.addEventListener('pointercancel', end, o)
  return () => {
    target.removeEventListener('pointerdown', start)
    target.removeEventListener('pointerup', end)
    target.removeEventListener('pointercancel', end)
  }
}

export type Ring = { from: 'wave' | 'tap'; t: number; k: number; push: number }

const WAVE = 900 // ms per unit of `t`
const TAP = 900

/** The one ring the field draws at `now`: a confirmation wave first, then a tap. */
export function ring(now: number, at: { wave: number; tap: number }): Ring | null {
  const run = (start: number, ms: number) => (start > 0 ? (now - start) / ms : -1)
  const wave = run(at.wave, WAVE)
  if (wave >= 0 && wave <= 1.3) return { from: 'wave', t: wave, k: 1, push: 0.2 }
  const tap = run(at.tap, TAP)
  if (tap >= 0 && tap <= 1) return { from: 'tap', t: tap, k: 0.55 * (1 - tap) * (1 - tap), push: 0.35 }
  return null
}
