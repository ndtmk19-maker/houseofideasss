import { motion, useMotionValue } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

const OFFSET = { x: 18, y: 6 }
const EDGE = 8

/**
 * Micro Club `src/components/featured-events/cursor-badge.tsx`: the hovered item's name following the pointer, by
 * Motion values (no render per move). Generalised: any element under the pointer with `data-badge` names itself, so the
 * event chain and the workshops list share one badge. Decorative; hidden on touch screens.
 */
export function CursorBadge() {
  const ref = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const [label, setLabel] = useState<string | null>(null)
  const [img, setImg] = useState<string | null>(null)
  useEffect(() => {
    let last: string | null = null
    const follow = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !ref.current) return
      const el = (e.target as Element | null)?.closest?.('[data-badge]') as HTMLElement | null
      const next = el?.dataset.badge ?? null
      if (next !== last) {
        last = next
        setLabel(next)
        setImg(el?.dataset.badgeImg ?? null)
      }
      const w = ref.current.offsetWidth
      const h = ref.current.offsetHeight
      x.set(Math.min(e.clientX + OFFSET.x, innerWidth - w - EDGE))
      y.set(Math.min(e.clientY + OFFSET.y, innerHeight - h - EDGE))
    }
    addEventListener('pointermove', follow, { passive: true })
    return () => removeEventListener('pointermove', follow)
  }, [x, y])
  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      style={{ x, y }}
      className={`pointer-events-none fixed top-0 left-0 z-[70] transition-opacity duration-150 [@media(any-hover:none)]:hidden ${label ? 'opacity-100' : 'opacity-0'}`}
    >
      {img && <img src={img} alt="" className="mb-1 block h-28 w-24 object-cover grayscale-[0.2]" />}
      <span className="block bg-gold px-3 py-1 font-display text-[13px] font-semibold whitespace-nowrap text-ink uppercase">{label}</span>
    </motion.div>
  )
}
