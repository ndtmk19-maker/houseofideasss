import { ArrowUpRight, CalendarDays, MapPin, Users } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { Img } from '../components/Img'
import { Peel } from '../components/Peel'
import { cld } from '../lib/cld'
import { IS_MOBILE } from '../lib/device'
import { useClubData } from '../lib/data'
import { longDate } from '../lib/dates'
import { world } from '../world/store'

/**
 * Act 4: the latest event. VIC ENP's peak (ClubLifePeak): the field rises off the horizon and resolves, point by point,
 * into the event's poster laid out in this frame; the real photo then fades in over its own points and the field lies
 * back down. The frame is measured here and handed to the world (world.photo); the progress drives `--sk` (VIC useScrub).
 */
export function Spotlight({ still }: { still: boolean }) {
  const { events } = useClubData()
  const ev = events[0]
  const root = useRef<HTMLElement>(null)
  const frame = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ev || still) return
    world.photoSrc = cld(ev.image, 640)
    const measure = () => {
      const r = frame.current?.getBoundingClientRect()
      if (!r) return
      // the frame's place once pinned: its offset inside the sticky stage, which pins at the top of the screen
      const stage = frame.current!.closest('[data-stage]')?.getBoundingClientRect()
      world.photo = { cx: r.left + r.width / 2, cy: r.top - (stage?.top ?? 0) + r.height / 2, w: r.width, h: r.height }
    }
    let io: IntersectionObserver | null = null
    if (IS_MOBILE && frame.current) {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            measure()
            io?.disconnect()
          }
        },
        { rootMargin: '400px 0px' },
      )
      io.observe(frame.current)
    } else {
      measure()
    }
    const ro = new ResizeObserver(measure)
    addEventListener('resize', measure)
    if (frame.current) ro.observe(frame.current)
    const scrub = () => {
      const k = world.act === 'spotlight' ? world.progress : ['top', 'about', 'numbers', 'departments'].includes(world.act) ? 0 : 1
      root.current?.style.setProperty('--sk', k.toFixed(3))
    }
    world.listeners.add(scrub)
    return () => {
      io?.disconnect()
      ro.disconnect()
      removeEventListener('resize', measure)
      world.listeners.delete(scrub)
      world.photo = null
    }
  }, [ev, still])

  if (!ev) return null
  return (
    <section
      ref={root}
      id="spotlight"
      data-act="spotlight"
      data-pin={still ? undefined : ''}
      aria-labelledby="spot-title"
      className="relative"
      style={{ height: still ? undefined : '280lvh', '--sk': still ? 1 : 0 } as CSSProperties}
    >
      <div data-stage className={still ? 'py-[12vh]' : 'sticky top-0 h-[100lvh] overflow-hidden'}>
        <div className="shell grid h-full items-center gap-10 py-[calc(var(--bar)+40px)] lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:py-0">
          <div className="relative z-10 max-lg:order-2 [opacity:clamp(0,calc((var(--sk)-0.3)*5),1)] [transform:translateY(calc((1-clamp(0,calc((var(--sk)-0.3)*5),1))*30px))]">
            <p className="t-eyebrow text-gold">03 — Latest event</p>
            <h2 id="spot-title" className="mt-5 font-display text-[length:var(--t-act)] leading-[0.95] font-extrabold tracking-[-0.04em] text-white">
              <Peel text={ev.name} className="in" />
            </h2>
            <ul className="mt-8 grid gap-3 text-bone/85">
              <li className="flex items-center gap-3">
                <CalendarDays size={18} className="text-gold" aria-hidden="true" /> {longDate(ev.date)} · {ev.start}–{ev.end}
              </li>
              <li className="flex items-center gap-3">
                <MapPin size={18} className="text-gold" aria-hidden="true" /> {ev.location}
              </li>
              {ev.visitors ? (
                <li className="flex items-center gap-3">
                  <Users size={18} className="text-gold" aria-hidden="true" /> {ev.visitors.toLocaleString('en')} visitors
                </li>
              ) : null}
            </ul>
            <p className="mt-8 line-clamp-4 max-w-[34rem] text-bone/75">{ev.description}</p>
            <Link to={`/events/${ev.id}`} className="btn mt-9">
              Read about it <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="relative max-lg:order-1 max-lg:mx-auto max-lg:w-[min(64vw,340px)] lg:justify-self-end">
            <div ref={frame} className="relative aspect-[4/5] w-[min(34vw,460px)] max-lg:w-full">
              <div className="absolute inset-0 overflow-hidden [opacity:clamp(0,calc((var(--sk)-0.44)*6),1)] [clip-path:inset(0_0_calc((1-clamp(0,calc((var(--sk)-0.4)*4),1))*100%)_0)]">
                <Img src={ev.image} alt={`${ev.name} poster`} width={720} className="h-full w-full object-cover" />
              </div>
              <span aria-hidden="true" className="absolute -top-3 -left-3 size-6 border-t border-l border-gold [opacity:calc(var(--sk)*3)]" />
              <span aria-hidden="true" className="absolute -right-3 -bottom-3 size-6 border-r border-b border-gold [opacity:calc(var(--sk)*3)]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
