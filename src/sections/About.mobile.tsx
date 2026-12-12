import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { cn } from '../lib/cn'
import { useReducedMotion } from '../lib/motion'
import { world } from '../world/store'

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

const PHOTOS = Array.from({ length: 12 }, (_, i) => `${import.meta.env.BASE_URL}photos/club-${String(i + 1).padStart(2, '0')}.webp`)

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export function AboutMobile() {
  const reduce = useReducedMotion()
  const secRef = useRef<HTMLElement>(null)
  const perspRef = useRef<HTMLDivElement>(null)
  const spiralRef = useRef<HTMLDivElement>(null)
  const textRefs = useRef<(HTMLParagraphElement | null)[]>([])

  const count = PHOTOS.length
  const step = (TURNS * 360) / (count - 1)
  const stripW = PANEL_W / STRIPS
  const stripA = (stripW / RADIUS) * (180 / Math.PI)

  const layout = useMemo(() => {
    const clear = (side: 'left' | 'right', n: number) => {
      const facing = side === 'left' ? 90 : 270
      const slot = (facing + 360 * n - START + step / 2) / (step + SCROLL_TURN / count)
      return `${slot * PITCH}px`
    }
    return [
      { top: clear('left', 0), className: 'left-4 sm:left-6 lg:left-[var(--gut)] lg:max-w-[22rem]' },
      { top: clear('right', 0), className: 'right-4 text-right sm:right-6 lg:right-[8%] lg:max-w-[24rem]' },
      { top: clear('left', 1), className: 'left-4 sm:left-6 lg:left-[var(--gut)] lg:max-w-[30rem]' },
    ]
  }, [count, step])

  // Apply the 12 photo CSS variables on perspRef without triggering any React re-render of the 72 strips.
  useEffect(() => {
    let applied = false
    const applyPhotos = () => {
      if (applied || !perspRef.current) return
      applied = true
      const st = perspRef.current.style
      for (let i = 0; i < PHOTOS.length; i++) {
        st.setProperty(`--p${i}`, `url(${PHOTOS[i]})`)
      }
    }
    if (world.lit) {
      applyPhotos()
      return
    }
    const checkLit = () => {
      if (world.lit) applyPhotos()
    }
    world.listeners.add(checkLit)
    let io: IntersectionObserver | null = null
    if (secRef.current) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            applyPhotos()
            io?.disconnect()
          }
        },
        { rootMargin: '800px 0px' },
      )
      io.observe(secRef.current)
    }
    const timer = setTimeout(applyPhotos, 3600)
    return () => {
      world.listeners.delete(checkLit)
      io?.disconnect()
      clearTimeout(timer)
    }
  }, [])

  // Viewport-scoped scroll progress: measures ONLY when #about enters the 200px margin around viewport (zero mount reflow).
  useEffect(() => {
    const sec = secRef.current
    if (!sec) return

    let visible = false
    let raf = 0

    type Bounds = {
      spStart: number
      spRange: number
      texts: { el: HTMLParagraphElement; start: number; range: number }[]
    }
    let bounds: Bounds | null = null

    const measure = () => {
      const pEl = perspRef.current
      if (!pEl) return
      const y = scrollY
      const vh = innerHeight
      const pr = pEl.getBoundingClientRect()
      const spStart = pr.top + y - vh * 0.5
      const spEnd = pr.bottom + y - vh * 0.5
      const texts: Bounds['texts'] = []
      for (const el of textRefs.current) {
        if (!el) continue
        const r = el.getBoundingClientRect()
        const start = r.top + y - vh * 0.9
        const end = r.bottom + y - vh * 0.55
        texts.push({ el, start, range: Math.max(1, end - start) })
      }
      bounds = { spStart, spRange: Math.max(1, spEnd - spStart), texts }
    }

    const update = () => {
      raf = 0
      if (!bounds) measure()
      if (!bounds) return
      const y = scrollY
      const sp = clamp01((y - bounds.spStart) / bounds.spRange)
      if (perspRef.current) perspRef.current.style.perspectiveOrigin = `50% ${(sp * 100).toFixed(2)}%`
      if (spiralRef.current) spiralRef.current.style.transform = `rotateY(${(sp * SCROLL_TURN).toFixed(2)}deg)`
      for (const t of bounds.texts) {
        const rv = reduce ? 1 : clamp01((y - t.start) / t.range)
        t.el.style.setProperty('--reveal', rv.toFixed(3))
      }
    }

    const schedule = () => {
      if (!visible || raf) return
      raf = requestAnimationFrame(update)
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false
        if (visible) schedule()
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(sec)

    const onResize = () => {
      bounds = null
      if (visible) schedule()
    }

    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', onResize, { passive: true })

    return () => {
      io.disconnect()
      removeEventListener('scroll', schedule)
      removeEventListener('resize', onResize)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduce])

  return (
    <section ref={secRef} id="about" data-act="about" aria-labelledby="about-title" className="relative overflow-hidden pt-[14vh]">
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
          <div
            ref={perspRef}
            aria-hidden="true"
            style={{ height: count * PITCH, perspective: u(PERSPECTIVE), perspectiveOrigin: '50% 0%' }}
            className="about-spiral relative"
          >
            <div ref={spiralRef} className="absolute inset-y-0 left-1/2 [transform-style:preserve-3d] will-change-transform">
              {PHOTOS.map((_, panel) =>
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
                        backgroundImage: `var(--p${panel})`,
                        backgroundSize: `${STRIPS * 100}% 100%`,
                        backgroundPositionX: `${(strip / (STRIPS - 1)) * 100}%`,
                      }}
                    />
                  )
                }),
              )}
            </div>
          </div>
          {PARAGRAPHS.map((p, i) => {
            const chars = Array.from(p)
            return (
              <p
                key={p}
                ref={(el) => {
                  textRefs.current[i] = el
                }}
                className={cn('absolute w-[calc(50%-1.5rem)] -translate-y-1/2 font-display text-[clamp(17px,2vw,30px)] leading-[1.2] font-medium tracking-[-0.015em] text-white', layout[i].className)}
                style={{ top: layout[i].top, '--reveal': reduce ? 1 : 0 } as CSSProperties}
              >
                <span className="sr-only">{p}</span>
                <span aria-hidden="true">
                  {chars.map((c, ci) => (
                    <span key={ci} className="rv-char" style={{ '--i': ci / chars.length } as CSSProperties}>
                      {c}
                    </span>
                  ))}
                </span>
              </p>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default AboutMobile
