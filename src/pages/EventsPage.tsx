import { Link } from 'react-router'
import DiscCascade, { type DiscItem } from '../components/DiscCascade'
import { useClubData } from '../lib/data'
import { longDate } from '../lib/dates'
import type { ClubEvent } from '../content/snapshot'
import { useFrozenWorld } from '../world/freeze'
import { PageHead } from './PageHead'

/** A square crop of the poster for the disc's label (Cloudinary fills and centres on the subject); others pass through. */
function square(src: string, size = 640) {
  if (!src.includes('res.cloudinary.com') || !src.includes('/upload/')) return src
  const [head, tail] = src.split('/upload/')
  return `${head}/upload/f_auto,q_auto,c_fill,g_auto,w_${size},h_${size}/${tail.replace(/^(?:[a-z]_[^/]+,?)+\//, '')}`
}

function toDisc(e: ClubEvent): DiscItem {
  const credits = [
    { label: 'Date', value: longDate(e.date) },
    { label: 'Venue', value: e.location },
    ...(e.start ? [{ label: 'Hours', value: e.end ? `${e.start}–${e.end}` : e.start }] : []),
    ...(e.visitors ? [{ label: 'Visitors', value: e.visitors.toLocaleString('en') }] : []),
    ...(e.guests.length ? [{ label: 'Guests', value: e.guests.slice(0, 3).map((g) => g.name) }] : []),
  ].filter((c) => (Array.isArray(c.value) ? c.value.length : c.value))
  return {
    id: e.id,
    title: e.name,
    src: square(e.image),
    alt: `${e.name} poster`,
    credits,
    summary: e.description.replace(/\s+/g, ' ').trim(),
    href: `/events/${e.id}`,
    fine: [e.location, longDate(e.date), e.visitors ? `${e.visitors} visitors` : ''].filter(Boolean).join('  ·  '),
    labelStyle: e.name.length > 22 ? 'block' : 'arc',
  }
}

export default function EventsPage() {
  const { events } = useClubData()
  // the page carries its own motion (the discs), so the world behind it holds still
  useFrozenWorld()
  const visitors = events.reduce((s, e) => s + (e.visitors ?? 0), 0)
  const discs = events.map(toDisc)
  return (
    <>
      <PageHead eyebrow="House of Ideas · Events" title="Our events">
        <p className="max-w-[30rem] text-mute">Conferences, expos, awareness days and open days, hosted at the {`University of Algiers 3`}.</p>
        <p className="t-mono text-bone">
          {events.length} events · {visitors.toLocaleString('en')} visitors
        </p>
      </PageHead>
      <section data-act="page" className="shell pb-[12vh]" aria-label="All events">
        <div data-reveal>
          <DiscCascade
            items={discs}
            ariaLabel="House of Ideas events"
            kicker={(d, i) => `${i === 0 ? 'Latest event' : `Event ${String(events.length - i).padStart(2, '0')}`} · ${events[i] ? longDate(events[i].date) : ''}`}
          />
        </div>
        {/* every event stays one link away for keyboards, screen readers and search engines */}
        <ol className="sr-only">
          {events.map((e) => (
            <li key={e.id}>
              <Link to={`/events/${e.id}`}>
                {e.name}, {longDate(e.date)}
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
