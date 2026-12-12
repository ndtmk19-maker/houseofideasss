import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import FrostedFolder from '../components/FrostedFolder'
import { cld } from '../lib/cld'
import { useClubData } from '../lib/data'
import { useMedia } from '../lib/motion'
import { shortDate, year } from '../lib/dates'

/**
 * Act 5: every event the club has run, filed in one frosted folder. Opening it slides the posters out over the table;
 * each print opens its event. The table is transparent, so the world's horizon runs under the folder.
 */
export function EventsFolder() {
  const { events } = useClubData()
  const phone = useMedia('(max-width: 699px)')
  const years = events.map((e) => year(e.date)).sort()
  const span = years.length ? (years[0] === years[years.length - 1] ? years[0] : `${years[0]}–${years[years.length - 1]}`) : ''
  const sheets = events.slice(0, 8).map((e, i) => ({
    image: cld(e.image, 640),
    alt: `${e.name} poster`,
    code: `No. ${String(events.length - i).padStart(2, '0')}`,
    title: e.name,
    detail: shortDate(e.date) + (e.visitors ? ` · ${e.visitors} visitors` : ''),
    href: `/events/${e.id}`,
  }))
  return (
    <section id="events" data-act="events" aria-labelledby="events-title" className="relative pt-[12vh]">
      <div className="shell flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="t-eyebrow text-gold" data-reveal>
            04 — Events
          </p>
          <h2 id="events-title" className="t-act mt-3" data-reveal>
            Every event, so far
          </h2>
        </div>
        <Link to="/events" className="btn bg-night/40 backdrop-blur-sm" data-reveal>
          All events <ArrowRight size={18} />
        </Link>
      </div>
      <FrostedFolder
        title="Events"
        subtitle="House of Ideas archive"
        line={`University of Algiers 3 · ${span}`}
        footer={`${events.length} files inside`}
        wordmark="H.O.I"
        sheets={sheets}
        openLabel="Open the file"
        closeLabel="Close the file"
        height={phone ? "max(760px, 128svh)" : "max(640px, 100svh)"}
      />
    </section>
  )
}
