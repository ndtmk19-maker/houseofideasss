import { Code, Handshake, Megaphone, NotebookPen, PartyPopper, Users } from 'lucide-react'
import { useRef, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { Peel } from '../components/Peel'
import { DEPARTMENTS } from '../content/departments'
import { cn } from '../lib/cn'
import { DEPT_STEPS, stepAt, stepMiddle, total } from '../world/steps'
import { world } from '../world/store'

// Act 3: the departments. Ported from VIC ENP `src/sections/DepartmentsStage.tsx` and `src/sections/stage.ts`: one
// pinned stage, the door, six hard cuts the world snaps to (each department's glyph, a flash on landing), the exit
// into the horizon. The picker jumps to a cut's middle. Copy is the club's own: names and the services each runs.

const ICONS = { hr: Users, it: Code, er: Handshake, ia: PartyPopper, sec: NotebookPen, mkt: Megaphone }
const ORDER = ['top', 'about', 'numbers', 'departments']
const subscribe = (cb: () => void) => (world.listeners.add(cb), () => void world.listeners.delete(cb))

function useStep() {
  const read = () => {
    if (world.act === 'departments') return stepAt(DEPT_STEPS, world.progress).i
    return ORDER.includes(world.act) ? -1 : DEPT_STEPS.length - 1
  }
  return useSyncExternalStore(subscribe, read, read)
}

export function Departments({ still }: { still: boolean }) {
  const root = useRef<HTMLElement>(null)
  const step = useStep()
  const cut = step >= 1 && step <= DEPARTMENTS.length ? step - 1 : -1
  const jump = (i: number) => {
    const el = root.current
    if (!el) return
    const y = el.getBoundingClientRect().top + scrollY + stepMiddle(DEPT_STEPS, i) * (el.offsetHeight - innerHeight)
    if (world.go) world.go(y)
    else scrollTo({ top: y })
  }
  const tap = (e: MouseEvent) => {
    if (cut < 0 || (e.target as Element).closest('button, a')) return
    world.pulse = performance.now()
  }

  if (still) return <DepartmentsStill />

  return (
    <section
      ref={root}
      id="departments"
      data-act="departments"
      data-pin
      aria-labelledby="dept-title"
      className="relative"
      style={{ height: `${(total(DEPT_STEPS) + 1) * 100}lvh` }}
    >
      <div className="sticky top-0 h-[100lvh] overflow-hidden" onClick={tap}>
        {/* the door */}
        <div className={cn('absolute inset-0 flex flex-col justify-center transition-opacity duration-500', step <= 0 ? 'on opacity-100' : 'pointer-events-none opacity-0')}>
          <div className="shell">
            <p className="t-eyebrow text-gold">02 — Departments</p>
            <h2 id="dept-title" className="t-display mt-5 max-w-[9ch] text-white [filter:drop-shadow(0_6px_22px_rgb(4_2_8/0.55))]">
              <Peel text="Six departments, one house." mark={['house.']} />
            </h2>
            <p className="t-lead mt-8 max-w-[28rem] text-bone/80">Every member works in one of them. Scroll to walk through the house, or pick a department below.</p>
          </div>
        </div>

        {DEPARTMENTS.map((d, i) => {
          const on = i === cut
          return (
            <article
              key={d.id}
              id={`dept-${d.id}`}
              aria-labelledby={`dn-${d.id}`}
              className={cn('absolute inset-0 flex flex-col justify-end pb-[clamp(150px,22vh,220px)]', on ? 'on' : 'pointer-events-none')}
              style={{ '--c': d.accent } as CSSProperties}
            >
              <div className={cn('shell transition-opacity duration-200', on ? 'opacity-100' : 'opacity-0')}>
                <p className="t-mono flex items-center gap-4 text-mute">
                  <span style={{ color: d.accent }}>{String(i + 1).padStart(2, '0')}</span>
                  <span className="h-px w-12 bg-[var(--line-strong)]" />
                  <span>/ 06</span>
                </p>
                <h3 id={`dn-${d.id}`} className="mt-5 max-w-[11ch] font-display text-[length:var(--t-cut)] leading-[0.9] font-extrabold tracking-[-0.045em] text-white [filter:drop-shadow(0_6px_22px_rgb(4_2_8/0.55))]">
                  <Peel text={d.name} split />
                </h3>
                <p className="t-eyebrow mt-8 mb-3 text-mute">What the department runs</p>
                <ul className="flex max-w-[44rem] flex-wrap gap-2">
                  {d.services.map((s, k) => (
                    <li
                      key={s}
                      className={cn('chip bg-night/50 text-bone backdrop-blur-sm transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)]', on ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0')}
                      style={{ transitionDelay: on ? `${180 + k * 60}ms` : '0ms', borderColor: `color-mix(in srgb, ${d.accent} 45%, transparent)` }}
                    >
                      <span className="size-1.5" style={{ background: d.accent }} aria-hidden="true" />
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          )
        })}

        {/* the exit: the house's floor runs to the horizon */}
        <div className={cn('absolute inset-x-0 top-[22vh] text-center transition-opacity duration-700', step === DEPT_STEPS.length - 1 ? 'opacity-100' : 'opacity-0')} aria-hidden="true">
          <p className="t-eyebrow text-mute">Next</p>
          <p className="t-act mt-3 text-white">What happens in the house</p>
        </div>

        <nav
          aria-label="Jump to a department"
          className={cn('absolute right-0 bottom-[max(24px,4vh)] left-0 transition-opacity duration-500', step >= 0 && step < DEPT_STEPS.length - 1 ? 'opacity-100' : 'pointer-events-none opacity-0')}
        >
          <div className="shell flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {DEPARTMENTS.map((d, i) => (
              <button
                key={d.id}
                type="button"
                aria-current={i === cut}
                onClick={() => jump(i + 1)}
                className={cn(
                  'chip h-10 shrink-0 bg-night/60 backdrop-blur-sm transition-colors duration-300 hover:bg-bone hover:text-ink',
                  i === cut && '!bg-[var(--c)] !text-ink',
                )}
                style={{ '--c': d.accent, borderColor: i === cut ? d.accent : undefined } as CSSProperties}
              >
                <span className="lg:hidden">{d.short}</span>
                <span className="max-lg:hidden">{d.name}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
    </section>
  )
}

/** Tier 0 and reduced motion: the six departments as one still list, every service on show. */
function DepartmentsStill() {
  return (
    <section id="departments" data-act="departments" aria-labelledby="dept-title" className="py-[14vh]">
      <div className="shell">
        <p className="t-eyebrow text-gold">02 — Departments</p>
        <h2 id="dept-title" className="t-act mt-4">
          Six departments, one house
        </h2>
        <ol className="mt-12 border-t hairline">
          {DEPARTMENTS.map((d, i) => {
            const Icon = ICONS[d.glyph]
            return (
              <li key={d.id} className="grid gap-4 border-b hairline py-8 md:grid-cols-[80px_1fr_1.2fr] md:items-center">
                <span className="t-mono" style={{ color: d.accent }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="flex items-center gap-4 font-display text-3xl font-bold tracking-tight md:text-5xl">
                  <Icon size={36} strokeWidth={1.5} style={{ color: d.accent }} aria-hidden="true" />
                  {d.name}
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {d.services.map((s) => (
                    <li key={s} className="chip">
                      {s}
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
