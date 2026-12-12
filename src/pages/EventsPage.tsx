import type { CSSProperties } from 'react'
import { Link } from 'react-router'
import { SlantedImage } from '../components/SlantedImage'
import { useClubData } from '../lib/data'
import { longDate } from '../lib/dates'
import { PageHead } from './PageHead'

export default function EventsPage() {
  const { events } = useClubData()
  const visitors = events.reduce((s, e) => s + (e.visitors ?? 0), 0)
  return (
    <>
      <PageHead eyebrow="House of Ideas · Events" title="Our events">
        <p className="max-w-[30rem] text-mute">Conferences, expos, awareness days and open days, hosted at the {`University of Algiers 3`}.</p>
        <p className="t-mono text-bone">
          {events.length} events · {visitors.toLocaleString('en')} visitors
        </p>
      </PageHead>
      <section data-act="page" className="shell pb-[16vh]" aria-label="All events">
        <ol className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3 lg:grid-cols-4">
          {events.map((e, i) => (
            <li key={e.id} data-reveal style={{ '--d': `${(i % 4) * 80}ms` } as CSSProperties}>
              <Link to={`/events/${e.id}`} data-badge={e.name} className="group relative block">
                <SlantedImage src={e.image} alt={`${e.name} poster`} className="[&_img]:brightness-[0.85] group-hover:[&_img]:scale-[1.85] group-hover:[&_img]:brightness-100" />
                <div className="absolute bottom-[6%] left-0 w-[58%]">
                  <p className="t-eyebrow text-gold">{longDate(e.date)}</p>
                  <h2 className="mt-1 font-display text-[clamp(16px,1.6vw,22px)] leading-tight font-bold tracking-tight text-white">{e.name}</h2>
                  {e.visitors ? <p className="t-mono mt-1 text-mute">{e.visitors} visitors</p> : null}
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
