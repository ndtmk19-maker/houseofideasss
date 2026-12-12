import { motion, useScroll, useTransform } from 'motion/react'
import { useRef, type CSSProperties } from 'react'
import { RevealText } from '../components/RevealText'
import { cn } from '../lib/cn'

/**
 * "Who we are": Micro Club's About Us spiral (src/components/about/photo-spiral.tsx and spiral-scroll.tsx) wound with
 * House of Ideas' own event posters and training visuals, the club's welcome text typed in on the spiral's clear sides
 * (Micro Club reveal-text). Geometry and the clear-side solver are ported unchanged; only the photo set differs.
 */
const PANEL_W = 225
const PANEL_H = 150
const RADIUS = 340
const PERSPECTIVE = 1100
const PITCH = 150
const TURNS = 2
const START = -30
const SCROLL_TURN = -100
const STRIPS = 6

const PARAGRAPHS = [
  'Welcome to House Of Ideas at Algiers University 3.',
  'We are a club dedicated to teaching through insightful events and engaging workshops.',
  'Our mission is to create a space where students can acquire and enhance their skills and become a better version of themselves.',
]

const u = (px: number) => `calc(var(--u) * ${px})`

/** The club's own photos (public/photos, 900×600 WebP): its stages, audiences and teams. */
const PHOTOS = Array.from({ length: 12 }, (_, i) => `${import.meta.env.BASE_URL}photos/club-${String(i + 1).padStart(2, '0')}.webp`)

export function About() {
  const photos = PHOTOS
  const count = photos.length
  const step = (TURNS * 360) / (count - 1)
  const stripW = PANEL_W / STRIPS
  const stripA = (stripW / RADIUS) * (180 / Math.PI)
  const clear = (side: 'left' | 'right', n: number) => {
    const facing = side === 'left' ? 90 : 270
    const slot = (facing + 360 * n - START + step / 2) / (step + SCROLL_TURN / count)
    return `${slot * PITCH}px`
  }
  const layout = [
    { top: clear('left', 0), className: 'left-4 sm:left-6 lg:left-[var(--gut)] lg:max-w-[22rem]' },
    { top: clear('right', 0), className: 'right-4 text-right sm:right-6 lg:right-[8%] lg:max-w-[24rem]' },
    { top: clear('left', 1), className: 'left-4 sm:left-6 lg:left-[var(--gut)] lg:max-w-[30rem]' },
  ]
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start center', 'end center'] })
  const rotateY = useTransform(scrollYProgress, [0, 1], [0, SCROLL_TURN])
  const perspectiveOrigin = useTransform(scrollYProgress, (p) => `50% ${p * 100}%`)

  return (
    <section id="about" data-act="about" aria-labelledby="about-title" className="relative overflow-hidden pt-[14vh]">
      <div className="shell">
        <p className="t-eyebrow text-gold" data-reveal>
          01 — About the club
        </p>
        <h2 id="about-title" className="t-act mt-4 max-w-[12ch]" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
          Who we are
        </h2>
      </div>
      <div className="mx-auto max-w-[var(--container-site)] [mask-image:linear-gradient(to_bottom,transparent,black_8rem,black_calc(100%-8rem),transparent)] py-20 [--u:min(1px,calc(100vw/780))]">
        <div className="relative">
          <motion.div ref={ref} aria-hidden="true" style={{ height: count * PITCH, perspective: u(PERSPECTIVE), perspectiveOrigin }} className="relative">
            <motion.div style={{ rotateY }} className="absolute inset-y-0 left-1/2 [transform-style:preserve-3d] will-change-transform">
              {photos.map((src, panel) =>
                Array.from({ length: STRIPS }, (_, strip) => {
                  const angle = START + panel * step + (strip - (STRIPS - 1) / 2) * stripA
                  return (
                    <div
                      key={`${panel}-${strip}`}
                      className="absolute bg-night-high bg-no-repeat"
                      style={{
                        top: `calc(${(panel + 0.5) * PITCH}px - ${u(PANEL_H / 2)})`,
                        width: u(stripW + 1),
                        height: u(PANEL_H),
                        marginLeft: u(-(stripW + 1) / 2),
                        transform: `rotateY(${angle}deg) translateZ(${u(RADIUS)})`,
                        backgroundImage: `url(${src})`,
                        backgroundSize: `${STRIPS * 100}% 100%`,
                        backgroundPositionX: `${(strip / (STRIPS - 1)) * 100}%`,
                      }}
                    />
                  )
                }),
              )}
            </motion.div>
          </motion.div>
          {PARAGRAPHS.map((p, i) => (
            <RevealText
              key={p}
              text={p}
              className={cn('absolute w-[calc(50%-1.5rem)] -translate-y-1/2 font-display text-[clamp(17px,2vw,30px)] leading-[1.2] font-medium tracking-[-0.015em] text-white', layout[i].className)}
              style={{ top: layout[i].top }}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
