import { useEffect } from 'react'
import { isReduced } from '../../lib/motion'
import { world } from '../store'

// World.tsx's usePointer with ripple.ts's watchTaps and ring, for the phone's main-thread host. A copy rather than an
// import so the host chunk shares no module with the desktop world chunk (desktop keeps downloading exactly what it
// did); keep in step with ripple.ts.

const STILL = 10 // px a tap may wander
const SHORT = 300 // ms a tap may last
const WAVE = 900
const TAP = 900

/** ripple.ts ring(), reduced to "is a ring running" */
function ringing(now: number, at: { wave: number; tap: number }) {
  const run = (start: number, ms: number) => (start > 0 ? (now - start) / ms : -1)
  const wave = run(at.wave, WAVE)
  if (wave >= 0 && wave <= 1.3) return true
  const tap = run(at.tap, TAP)
  return tap >= 0 && tap <= 1
}

/** ripple.ts watchTaps */
function watchTaps(target: EventTarget, onTap: (x: number, y: number) => void, reduce: () => boolean) {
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

/** World.tsx usePointer: a finger only while it is held down, a mouse anywhere over the page, and taps. */
export function usePointer() {
  useEffect(() => {
    const p = world.pointer
    let held = false
    let vw = innerWidth
    let vh = innerHeight
    const size = () => ((vw = innerWidth), (vh = innerHeight))
    const at = (e: PointerEvent) => {
      p.x = (e.clientX / vw) * 2 - 1
      p.y = -((e.clientY / vh) * 2 - 1)
      p.on = true
    }
    const move = (e: PointerEvent) => (e.pointerType !== 'touch' || held) && at(e)
    const down = (e: PointerEvent) => e.pointerType === 'touch' && ((held = true), at(e))
    const up = (e: PointerEvent) => e.pointerType === 'touch' && ((held = false), (p.on = false))
    const leave = () => (p.on = false)
    const taps = watchTaps(
      window,
      (x, y) => {
        if (ringing(performance.now(), world)) return
        world.tap = performance.now()
        world.tapAt.x = (x / innerWidth) * 2 - 1
        world.tapAt.y = -((y / innerHeight) * 2 - 1)
      },
      () => isReduced(),
    )
    addEventListener('resize', size)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', down, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      removeEventListener('resize', size)
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      document.documentElement.removeEventListener('pointerleave', leave)
      taps()
      p.on = false
    }
  }, [])
}
