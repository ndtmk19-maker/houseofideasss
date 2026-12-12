import type { CSSProperties } from 'react'
import { cld } from '../lib/cld'
import { useClubData } from '../lib/data'

/**
 * Sponsors and the guests who spoke at the club's events, on Micro Club's endless marquee rows (trusted-by/
 * logo-marquee: each row rendered twice and slid by half its width, paused off screen, still with reduced motion).
 * Sponsors without a logo on file are set as names in the same tile grid.
 */
export function Partners() {
  const { sponsors, events } = useClubData()
  const guests = [...new Map(events.flatMap((e) => e.guests).filter((g) => g.image).map((g) => [g.name, g])).values()]
  return (
    <section id="partners" data-act="partners" aria-labelledby="pt-title" className="relative overflow-hidden py-[14vh]">
      <div className="shell flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="t-eyebrow text-gold" data-reveal>
            07 — Partners & guests
          </p>
          <h2 id="pt-title" className="t-act mt-4 max-w-[13ch]" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
            The people behind our stages
          </h2>
        </div>
        <p className="max-w-[26rem] text-mute" data-reveal style={{ '--d': '160ms' } as CSSProperties}>
          {sponsors.length} sponsors and {guests.length} guest speakers have supported House of Ideas events.
        </p>
      </div>

      <h3 className="sr-only">Sponsors</h3>
      <ul className="sr-only">
        {sponsors.map((s) => (
          <li key={s.name}>{s.name}</li>
        ))}
      </ul>
      <div className="marquee-box mask-x mt-14 border-y hairline" aria-hidden="true">
        <div className="marquee" style={{ '--dur': `${sponsors.length * 4.5}s` } as CSSProperties}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex">
              {[...sponsors, ...sponsors].map((s, i) => (
                <div key={`${copy}-${i}`} className="group grid h-36 w-60 shrink-0 place-items-center border-r hairline px-8 transition-colors duration-500 hover:bg-bone">
                  {s.image ? (
                    <img src={cld(s.image, 320)} alt="" loading="lazy" decoding="async" className="max-h-20 max-w-[140px] object-contain grayscale transition duration-500 group-hover:grayscale-0" />
                  ) : (
                    <span className="text-center font-display text-lg font-semibold tracking-tight uppercase group-hover:text-ink">{s.name}</span>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <h3 className="sr-only">Guest speakers</h3>
      <ul className="sr-only">
        {guests.map((g) => (
          <li key={g.name}>
            {g.name}, {g.roles.join(', ')}
          </li>
        ))}
      </ul>
      <div className="marquee-box mask-x mt-px" aria-hidden="true">
        <div className="marquee rev" style={{ '--dur': `${guests.length * 5}s` } as CSSProperties}>
          {[0, 1].map((copy) => (
            <div key={copy} className="flex">
              {guests.map((g) => (
                <figure key={`${copy}-${g.name}`} className="group relative h-72 w-56 shrink-0 overflow-hidden border-r hairline">
                  <img src={cld(g.image, 400)} alt="" width={224} height={288} loading="lazy" decoding="async" className="h-full w-full object-cover grayscale-[0.85] transition duration-700 group-hover:scale-105 group-hover:grayscale-0" />
                  <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night via-night/70 to-transparent p-4 pt-12">
                    <p className="font-display text-sm leading-tight font-bold text-white">{g.name}</p>
                    <p className="mt-1 line-clamp-2 text-xs text-mute">{g.roles.join(' · ')}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
