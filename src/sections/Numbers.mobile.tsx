import { useEffect, useRef, type CSSProperties } from 'react'
import { RouletteMobile } from '../components/Roulette.mobile'
import { useClubData } from '../lib/data'
import { useReducedMotion } from '../lib/motion'

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export function NumbersMobile() {
  const { events, workshops, formations } = useClubData()
  const visitors = events.reduce((s, e) => s + (e.visitors ?? 0), 0)
  const reduce = useReducedMotion()
  const ref = useRef<HTMLElement>(null)
  const drumsRef = useRef<{ digit: number; lag: number; el: HTMLSpanElement }[]>([])
  drumsRef.current = []

  const figures = [
    { n: events.length, label: 'Events hosted', note: 'Conferences, expos and open days' },
    { n: workshops.length, label: 'Workshops given', note: 'Free, hands-on, led by practitioners' },
    { n: formations.length, label: 'Member trainings', note: 'Exclusive to House of Ideas members' },
    { n: visitors, label: 'Event visitors', note: 'Recorded by the club across its events' },
  ]

  useEffect(() => {
    const sec = ref.current
    if (!sec) return
    let visible = false
    let raf = 0
    let start = 0
    let range = 1

    const measure = () => {
      const r = sec.getBoundingClientRect()
      const y = scrollY
      const vh = innerHeight
      start = r.top + y - vh * 0.85
      const end = r.top + y + r.height * 0.5 - vh * 0.55
      range = Math.max(1, end - start)
    }

    const update = () => {
      raf = 0
      const s = reduce ? 1 : clamp01((scrollY - start) / range)
      for (const d of drumsRef.current) {
        const at = clamp01((s - d.lag) / (1 - d.lag)) * d.digit
        d.el.style.setProperty('--at', at.toFixed(3))
      }
    }

    const schedule = () => {
      if (!visible || raf) return
      raf = requestAnimationFrame(update)
    }

    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? false
        if (visible) {
          measure()
          schedule()
        }
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(sec)

    const onResize = () => {
      if (visible) {
        measure()
        schedule()
      }
    }

    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', onResize, { passive: true })

    return () => {
      io.disconnect()
      removeEventListener('scroll', schedule)
      removeEventListener('resize', onResize)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduce, events.length, workshops.length, formations.length, visitors])

  return (
    <section ref={ref} data-act="numbers" aria-label="The club in figures" className="relative py-[12vh]">
      <dl className="shell grid grid-cols-2 border-t hairline lg:grid-cols-4">
        {figures.map((f, i) => (
          <div key={f.label} className="border-b hairline py-8 pr-4 odd:border-r lg:border-r lg:last:border-r-0 lg:[&:not(:first-child)]:pl-8" data-reveal style={{ '--d': `${i * 90}ms` } as CSSProperties}>
            <dt className="t-eyebrow text-mute">{f.label}</dt>
            <dd className="mt-3">
              <span className="sr-only">{f.n.toLocaleString('en')}</span>
              <span className="block font-display text-[length:var(--t-figure)] leading-none font-extralight tracking-[-0.05em] text-white">
                <RouletteMobile
                  value={f.n.toLocaleString('en')}
                  drumRef={(digit, lag, el) => {
                    if (el) drumsRef.current.push({ digit, lag, el })
                  }}
                />
              </span>
              <span className="mt-3 block text-sm text-mute">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default NumbersMobile
