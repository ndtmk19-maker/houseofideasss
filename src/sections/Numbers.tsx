import { useScroll } from 'motion/react'
import { useRef, type CSSProperties } from 'react'
import { Roulette } from '../components/Roulette'
import { useClubData } from '../lib/data'

/**
 * The club's record in four figures, each counted from its database (events, workshops, member trainings, and the
 * visitors the club recorded per event). The figures roll in on Micro Club's roulette drums, linked to the scroll.
 */
export function Numbers() {
  const { events, workshops, formations } = useClubData()
  const visitors = events.reduce((s, e) => s + (e.visitors ?? 0), 0)
  const ref = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'center 0.55'] })
  const figures = [
    { n: events.length, label: 'Events hosted', note: 'Conferences, expos and open days' },
    { n: workshops.length, label: 'Workshops given', note: 'Free, hands-on, led by practitioners' },
    { n: formations.length, label: 'Member trainings', note: 'Exclusive to House of Ideas members' },
    { n: visitors, label: 'Event visitors', note: 'Recorded by the club across its events' },
  ]
  return (
    <section ref={ref} data-act="numbers" aria-label="The club in figures" className="relative py-[12vh]">
      <dl className="shell grid grid-cols-2 border-t hairline lg:grid-cols-4">
        {figures.map((f, i) => (
          <div key={f.label} className="border-b hairline py-8 pr-4 odd:border-r lg:border-r lg:last:border-r-0 lg:[&:not(:first-child)]:pl-8" data-reveal style={{ '--d': `${i * 90}ms` } as CSSProperties}>
            <dt className="t-eyebrow text-mute">{f.label}</dt>
            <dd className="mt-3">
              <span className="sr-only">{f.n.toLocaleString('en')}</span>
              <span className="block font-display text-[length:var(--t-figure)] leading-none font-extralight tracking-[-0.05em] text-white">
                <Roulette value={f.n.toLocaleString("en")} step={scrollYProgress} />
              </span>
              <span className="mt-3 block text-sm text-mute">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
