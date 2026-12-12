import { motion, useTransform, type MotionValue } from 'motion/react'

/** Angle between two faces of the drum and its radius, in em of the number's size (Micro Club roulette-number.tsx). */
const FACE_ANGLE = 36
const RADIUS = '1.7em'
const FADE_PER_FACE = 0.45

/**
 * A figure on 3D roulette drums, one per digit: the faces 0..9 sit on a cylinder that turns on X with a scroll-linked
 * step, neighbours peeking above and below in perspective. Adapted from Micro Club
 * `src/components/statistics/roulette-number.tsx` (one drum of values there; here one drum per digit, so any figure
 * rolls into place). Decorative: the figure is given as text beside it.
 */
export function Roulette({ value, step }: { value: number | string; step: MotionValue<number> }) {
  const digits = String(value).split('')
  return (
    <span aria-hidden="true" className="inline-flex [perspective:6em]">
      {digits.map((d, i) =>
        d === ',' ? (
          <span key={i}>,</span>
        ) : (
          <Drum key={i} digit={Number(d)} step={step} lag={(digits.length - 1 - i) * 0.12} />
        ),
      )}
    </span>
  )
}

function Drum({ digit, step, lag }: { digit: number; step: MotionValue<number>; lag: number }) {
  // the step runs 0..1; each drum turns from 0 to its digit, later digits a little behind
  const at = useTransform(step, (s) => Math.max(0, Math.min(1, (s - lag) / (1 - lag))) * digit)
  return (
    <span className="relative inline-block h-[1.1em] w-[0.64em] [mask-image:linear-gradient(to_bottom,transparent,#000_28%,#000_72%,transparent)]">
      <span className="absolute inset-0 [transform-style:preserve-3d]">
        {Array.from({ length: 10 }, (_, n) => (
          <Face key={n} n={n} at={at} />
        ))}
      </span>
    </span>
  )
}

function Face({ n, at }: { n: number; at: MotionValue<number> }) {
  const transform = useTransform(at, (s) => `translateZ(-${RADIUS}) rotateX(${(s - n) * FACE_ANGLE}deg) translateZ(${RADIUS})`)
  const opacity = useTransform(at, (s) => Math.max(0, 1 - Math.abs(s - n) * FADE_PER_FACE))
  return (
    <motion.span style={{ transform, opacity }} className="absolute inset-x-0 top-1/2 -mt-[0.55em] block text-center leading-[1.1em] [backface-visibility:hidden]">
      {n}
    </motion.span>
  )
}
