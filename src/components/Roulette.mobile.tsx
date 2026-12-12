import type { CSSProperties } from 'react'

/**
 * Mobile-only CSS-variable driven 3D roulette drum: zero motion/react, zero per-face JS callbacks.
 * Each Drum sets `--at` on its span; each of the 10 faces computes rotateX and opacity in CSS.
 */
export function RouletteMobile({
  value,
  drumRef,
}: {
  value: number | string
  drumRef?: (digit: number, lag: number, el: HTMLSpanElement | null) => void
}) {
  const digits = String(value).split('')
  return (
    <span aria-hidden="true" className="inline-flex [perspective:6em]">
      {digits.map((d, i) =>
        d === ',' ? (
          <span key={i}>,</span>
        ) : (
          <DrumMobile key={i} digit={Number(d)} lag={(digits.length - 1 - i) * 0.12} drumRef={drumRef} />
        ),
      )}
    </span>
  )
}

const FACES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function DrumMobile({
  digit,
  lag,
  drumRef,
}: {
  digit: number
  lag: number
  drumRef?: (digit: number, lag: number, el: HTMLSpanElement | null) => void
}) {
  return (
    <span
      ref={(el) => drumRef?.(digit, lag, el)}
      style={{ '--at': 0 } as CSSProperties}
      className="relative inline-block h-[1.1em] w-[0.64em] [mask-image:linear-gradient(to_bottom,transparent,#000_28%,#000_72%,transparent)]"
    >
      <span className="absolute inset-0 [transform-style:preserve-3d]">
        {FACES.map((n) => (
          <span
            key={n}
            style={{ '--n': n } as CSSProperties}
            className="rl-face-mobile absolute inset-x-0 top-1/2 -mt-[0.55em] block text-center leading-[1.1em] [backface-visibility:hidden]"
          >
            {n}
          </span>
        ))}
      </span>
    </span>
  )
}
