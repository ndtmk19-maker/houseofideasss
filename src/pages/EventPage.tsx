import { ArrowLeft, ArrowRight, CalendarDays, Clock, MapPin, Users } from 'lucide-react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { InstagramIcon } from '../components/BrandIcons'
import { ApplicantForm } from '../components/Forms'
import { Img } from '../components/Img'
import { Peel } from '../components/Peel'
import { cld } from '../lib/cld'
import { useClubData } from '../lib/data'
import { longDate } from '../lib/dates'
import NotFound from './NotFound'

/** One event: the poster wiping in (VIC's event frame), the record, the guests and sponsors, and registration when open. */
export default function EventPage() {
  const { id } = useParams()
  const { events } = useClubData()
  const i = events.findIndex((e) => String(e.id) === id)
  const ev = events[i]
  if (!ev) return <NotFound />
  const next = events[(i + 1) % events.length]
  return (
    <article data-act="page" className="pb-[12vh]">
      <div className="shell grid gap-12 pt-[calc(var(--bar)+var(--edge)+8vh)] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-20">
        <div>
          <Link to="/events" className="t-eyebrow inline-flex items-center gap-2 text-mute hover:text-gold">
            <ArrowLeft size={14} /> All events
          </Link>
          <h1 className="t-display mt-8 text-white">
            <Peel text={ev.name} className="in" />
          </h1>
          <dl className="mt-10 grid grid-cols-2 border-t hairline" data-reveal>
            {[
              [CalendarDays, 'Date', longDate(ev.date)],
              [Clock, 'Time', `${ev.start}–${ev.end}`],
              [MapPin, 'Place', ev.location],
              ...(ev.visitors ? [[Users, 'Visitors', ev.visitors.toLocaleString('en')]] : []),
            ].map(([Icon, k, v], n) => {
              const I = Icon as typeof Users
              return (
                <div key={k as string} className="border-b hairline py-5 pr-4 odd:border-r [&:nth-child(even)]:pl-5">
                  <dt className="t-eyebrow flex items-center gap-2 text-mute">
                    <I size={14} aria-hidden="true" /> {k as string}
                  </dt>
                  <dd className="mt-2 text-bone" style={{ '--d': `${n * 60}ms` } as CSSProperties}>
                    {v as string}
                  </dd>
                </div>
              )
            })}
          </dl>
          <p className="t-lead mt-10 whitespace-pre-line text-bone/85" data-reveal>
            {ev.description}
          </p>
          {ev.instagram && (
            <a href={ev.instagram} target="_blank" rel="noopener noreferrer" className="btn mt-10" data-reveal>
              <InstagramIcon size={18} /> Watch the recap
            </a>
          )}
        </div>
        <div className="lg:pt-[6vh]">
          <div className="sticky top-[14vh] overflow-hidden bg-night-high animate-[wipe_1.1s_var(--ease-out-expo)_both]">
            <Img src={ev.image} alt={`${ev.name} poster`} width={1100} eager className="w-full" />
          </div>
        </div>
      </div>

      {ev.guests.length > 0 && (
        <section className="shell mt-[14vh]" aria-labelledby="guests-title">
          <h2 id="guests-title" className="t-act">
            Guests
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-px border hairline bg-[var(--line)] md:grid-cols-3 lg:grid-cols-4">
            {ev.guests.map((g, n) => (
              <li key={g.name} className="group bg-night" data-reveal style={{ '--d': `${(n % 4) * 70}ms` } as CSSProperties}>
                <div className="aspect-[4/5] overflow-hidden bg-night-high">
                  {g.image && <img src={cld(g.image, 500)} alt="" loading="lazy" className="h-full w-full object-cover grayscale-[0.6] transition duration-700 group-hover:scale-105 group-hover:grayscale-0" />}
                </div>
                <div className="p-4">
                  <p className="font-display font-bold text-white">{g.name}</p>
                  <p className="mt-1 text-sm text-mute">{g.roles.join(' · ')}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {ev.sponsors.length > 0 && (
        <section className="shell mt-[12vh]" aria-labelledby="sp-title">
          <h2 id="sp-title" className="t-act">
            Sponsors
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-px border hairline bg-[var(--line)] md:grid-cols-4">
            {ev.sponsors.map((s) => (
              <li key={s.name} className="grid h-36 place-items-center bg-night p-6 text-center">
                {s.image ? <img src={cld(s.image, 320)} alt={s.name} loading="lazy" className="max-h-20 max-w-[150px] object-contain" /> : <span className="font-display text-lg font-semibold uppercase">{s.name}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="shell mt-[12vh] grid gap-10 border-t hairline pt-12 lg:grid-cols-2" aria-labelledby="reg-title">
        <div>
          <h2 id="reg-title" className="t-act">
            {ev.available ? 'Register' : 'Registrations closed'}
          </h2>
          <p className="mt-6 max-w-[28rem] text-mute">
            {ev.available ? 'Places are limited. Fill in the form and the organisers will confirm your place.' : 'This event has taken place. Subscribe to the newsletter to hear about the next one first.'}
          </p>
          {!ev.available && (
            <Link to="/#contact" className="btn btn-gold mt-8">
              Get the newsletter <ArrowRight size={18} />
            </Link>
          )}
        </div>
        {ev.available && <ApplicantForm kind="event" id={ev.id} />}
      </section>

      {next && next.id !== ev.id && (
        <Link to={`/events/${next.id}`} className="group shell mt-[12vh] flex items-end justify-between gap-6 border-t hairline pt-10">
          <div>
            <p className="t-eyebrow text-mute">Next event</p>
            <p className="mt-3 font-display text-[length:var(--t-act)] leading-none font-light tracking-[-0.03em] uppercase transition-colors group-hover:text-gold">{next.name}</p>
          </div>
          <ArrowRight size={40} strokeWidth={1.2} className="shrink-0 transition-transform duration-500 group-hover:translate-x-2" />
        </Link>
      )}
    </article>
  )
}
