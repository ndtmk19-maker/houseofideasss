import { ArrowRight, ChevronDown } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { ApplicantForm } from '../components/Forms'
import { Dialog } from '../components/Dialog'
import type { Workshop } from '../content/snapshot'
import { cld } from '../lib/cld'
import { cn } from '../lib/cn'
import { useClubData } from '../lib/data'
import { shortDate, year } from '../lib/dates'

/**
 * The workshops, as Micro Club's "Hall of Projects" table (src/sections/featured-projects.tsx): one hairline row per
 * workshop, the tutor's portrait riding the cursor badge, a row opening in place (Micro Club's grid-rows accordion) to
 * the description and, when the club has opened it, the registration form. On paper: VIC's one light act, which also
 * rests the world (data-cover).
 */
export function WorkshopTable({ items, light = true }: { items: Workshop[]; light?: boolean }) {
  const [open, setOpen] = useState<number | null>(null)
  const [register, setRegister] = useState<Workshop | null>(null)
  return (
    <>
      <ol className={cn('border-t', light ? 'border-ink/15' : 'hairline')}>
        {items.map((w, i) => {
          const isOpen = open === w.id
          return (
            <li key={w.id} className={cn('border-b', light ? 'border-ink/15' : 'hairline')} data-reveal style={{ '--d': `${Math.min(i, 6) * 50}ms` } as CSSProperties}>
              <h3>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`ws-${w.id}`}
                  onClick={() => setOpen(isOpen ? null : w.id)}
                  data-badge={w.tutor?.name ? `with ${w.tutor.name}` : undefined}
                  data-badge-img={w.tutor?.image ? cld(w.tutor.image, 200) : undefined}
                  className={cn(
                    'group grid w-full cursor-pointer grid-cols-[56px_1fr_auto] items-center gap-4 py-5 text-left transition-[padding] duration-500 ease-[var(--ease-out-expo)] md:grid-cols-[90px_1.4fr_1fr_auto] md:gap-8 md:py-7',
                    'hover:pl-3',
                  )}
                >
                  <span className={cn('t-mono', light ? 'text-ink-mute' : 'text-mute')}>{year(w.date)}</span>
                  <span className="font-display text-[clamp(20px,2.4vw,34px)] leading-[1.05] font-medium tracking-[-0.025em] uppercase">{w.name}</span>
                  <span className={cn('text-sm max-md:hidden', light ? 'text-ink-mute' : 'text-mute')}>
                    {w.tutor?.name}
                    {w.tutor?.role && <span className="block text-xs opacity-80">{w.tutor.role}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={cn('chip max-sm:hidden', w.available ? 'chip-solid' : '')}>{w.available ? 'Open' : 'Free'}</span>
                    <ChevronDown size={20} className={cn('transition-transform duration-500', isOpen && 'rotate-180')} aria-hidden="true" />
                  </span>
                </button>
              </h3>
              <div id={`ws-${w.id}`} role="region" inert={!isOpen} className={cn('grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-quart)]', isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
                <div className="overflow-hidden">
                  <div className="grid gap-6 pb-8 md:grid-cols-[90px_1.4fr_1fr_auto] md:gap-8">
                    <span className="max-md:hidden" />
                    <p className={cn('max-w-[40rem] whitespace-pre-line', light ? 'text-ink/80' : 'text-bone/80')}>{w.description}</p>
                    <dl className={cn('grid content-start gap-1 text-sm', light ? 'text-ink-mute' : 'text-mute')}>
                      <dt className="t-eyebrow">When</dt>
                      <dd className={light ? 'text-ink' : 'text-bone'}>
                        {shortDate(w.date)} · {w.start}–{w.end}
                      </dd>
                      {w.tutor && (
                        <>
                          <dt className="t-eyebrow mt-3">Tutor</dt>
                          <dd className={light ? 'text-ink' : 'text-bone'}>
                            {w.tutor.name}, {w.tutor.role}
                          </dd>
                        </>
                      )}
                    </dl>
                    <div>
                      {w.available ? (
                        <button type="button" className="btn btn-gold" onClick={() => setRegister(w)}>
                          Register <ArrowRight size={18} />
                        </button>
                      ) : (
                        <span className={cn('t-eyebrow', light ? 'text-ink-mute' : 'text-mute')}>Registrations closed</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ol>
      <Dialog open={!!register} onClose={() => setRegister(null)} title={register ? `Register · ${register.name}` : ''}>
        {register && <ApplicantForm kind="workshop" id={register.id} />}
      </Dialog>
    </>
  )
}

export function WorkshopsHall() {
  const { workshops } = useClubData()
  return (
    <section id="workshops" data-act="workshops" data-cover aria-labelledby="ws-title" className="on-paper relative z-[3] bg-paper py-[16vh] text-ink">
      <div className="shell">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="t-eyebrow text-violet" data-reveal>
              05 — Workshops
            </p>
            <h2 id="ws-title" className="t-act mt-4 max-w-[10ch] text-violet-deep" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
              The hall of workshops
            </h2>
          </div>
          <p className="max-w-[24rem] text-ink-mute" data-reveal style={{ '--d': '160ms' } as CSSProperties}>
            {workshops.length} free workshops so far, each led by a practitioner. Open a row to read what it covered.
          </p>
        </div>
        <WorkshopTable items={workshops.slice(0, 8)} />
        <Link to="/workshops" className="btn mt-12">
          All {workshops.length} workshops <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  )
}
