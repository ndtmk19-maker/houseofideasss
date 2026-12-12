import { CalendarDays, Clock, MapPin } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Img } from '../components/Img'
import { cn } from '../lib/cn'
import { useClubData } from '../lib/data'
import { longDate } from '../lib/dates'

/**
 * The member trainings ("Exclusive formations, only for HI members"). The picture holds still while the list scrolls
 * past it; each new training wipes in over the last from the left edge, Micro Club's menu wipe (use-wipe-clip) turned
 * into a gallery transition.
 */
export function Formations() {
  const { formations } = useClubData()
  const [active, setActive] = useState(0)
  const items = useRef<(HTMLElement | null)[]>([])
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(Number((e.target as HTMLElement).dataset.i))),
      { rootMargin: '-45% 0px -45% 0px' },
    )
    items.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [formations.length])

  return (
    <section id="formations" data-act="formations" aria-labelledby="fm-title" className="relative py-[16vh]">
      <div className="shell">
        <p className="t-eyebrow text-gold" data-reveal>
          06 — Trainings
        </p>
        <h2 id="fm-title" className="t-act mt-4 max-w-[14ch]" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
          Exclusive trainings, only for HI members
        </h2>
        <div className="mt-16 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div className="max-lg:hidden">
            <div className="sticky top-[18vh] aspect-[4/5] w-full max-w-[520px] overflow-hidden bg-night-high">
              {formations.map((f, i) => (
                <div
                  key={f.id}
                  className={cn('absolute inset-0 transition-[clip-path] duration-[1100ms] ease-[var(--ease-in-out-quart)]', i === active ? '[clip-path:inset(0_0_0_0)]' : i < active ? '[clip-path:inset(0_0_0_0)]' : '[clip-path:inset(0_0_0_100%)]')}
                  style={{ zIndex: i }}
                >
                  <Img src={f.image} alt="" width={900} className={cn('h-full w-full object-cover transition-transform duration-[1400ms] ease-[var(--ease-out-expo)]', i === active ? 'scale-100' : 'scale-110')} />
                </div>
              ))}
              <div className="absolute inset-x-0 bottom-0 z-10 flex justify-between p-4 t-mono text-white mix-blend-difference">
                <span>{String(active + 1).padStart(2, '0')}</span>
                <span>/ {String(formations.length).padStart(2, '0')}</span>
              </div>
            </div>
          </div>
          <ol>
            {formations.map((f, i) => (
              <li key={f.id} ref={(el) => void (items.current[i] = el)} data-i={i} className="flex min-h-[64vh] flex-col justify-center border-t hairline py-12 first:border-t-0 lg:first:pt-0">
                <Img src={f.image} alt="" width={720} className="mb-8 aspect-[4/3] w-full object-cover lg:hidden" />
                <p className={cn('t-mono transition-colors duration-500', i === active ? 'text-gold' : 'text-mute')}>{String(i + 1).padStart(2, '0')}</p>
                <h3 className={cn('mt-3 font-display text-[clamp(30px,3.6vw,56px)] leading-[1] font-bold tracking-[-0.035em] transition-colors duration-500', i === active ? 'text-white' : 'text-white/45')}>{f.name}</h3>
                <ul className="mt-6 grid gap-2 text-sm text-mute">
                  <li className="flex items-center gap-3">
                    <CalendarDays size={16} aria-hidden="true" /> {longDate(f.date)}
                  </li>
                  <li className="flex items-center gap-3">
                    <Clock size={16} aria-hidden="true" /> {f.start}–{f.end}
                  </li>
                  <li className="flex items-center gap-3">
                    <MapPin size={16} aria-hidden="true" /> {f.location}
                  </li>
                </ul>
                <p className="mt-6 max-w-[34rem] whitespace-pre-line text-bone/80">{f.description}</p>
                {f.tutor && f.tutor.name !== f.location && (
                  <p className="t-eyebrow mt-6 text-mute">
                    Trainer · <span className="text-bone">{f.tutor.name}</span>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}
