import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../lib/cn'
import { scrollToTarget, useAct } from '../scroll/runtime'

/**
 * The waypoint rail (VIC ENP `src/components/Rail.tsx`): a dot per act, a lit line running to the current one, the act's
 * name flashing for about two seconds on entering it, every name on hover or keyboard focus. Desktop only: on phones
 * the menu carries the same links.
 */
const ACTS = [
  { id: 'top', name: 'Start', acts: ['top'] },
  { id: 'about', name: 'About', acts: ['about', 'numbers'] },
  { id: 'departments', name: 'Departments', acts: ['departments'] },
  { id: 'spotlight', name: 'Events', acts: ['spotlight', 'events'] },
  { id: 'workshops', name: 'Workshops', acts: ['workshops'] },
  { id: 'formations', name: 'Trainings', acts: ['formations'] },
  { id: 'partners', name: 'Partners', acts: ['partners'] },
  { id: 'reviews', name: 'Reviews', acts: ['reviews'] },
  { id: 'contact', name: 'Join', acts: ['close'] },
]

export function Rail() {
  const act = useAct()
  const now = Math.max(0, ACTS.findIndex((a) => a.acts.includes(act)))
  const nav = useRef<HTMLElement>(null)
  const [flash, setFlash] = useState(-1)
  useEffect(() => {
    setFlash(now)
    const t = setTimeout(() => setFlash(-1), 2000)
    return () => clearTimeout(t)
  }, [now])
  useLayoutEffect(() => {
    const dot = nav.current?.querySelectorAll<HTMLElement>('a')[now]
    const first = nav.current?.querySelector<HTMLElement>('a')
    nav.current?.style.setProperty('--fill', dot && first ? `${dot.offsetTop - first.offsetTop}px` : '0px')
  }, [now])
  return (
    <nav ref={nav} aria-label="Waypoints" className="rail group/rail fixed top-1/2 left-[var(--rail)] z-[55] hidden -translate-y-1/2 flex-col gap-[18px] lg:flex">
      <span aria-hidden="true" className="absolute top-[7px] left-[6.5px] h-[calc(100%-14px)] w-px bg-[var(--line-strong)]" />
      <span aria-hidden="true" className="absolute top-[7px] left-[6.5px] h-[var(--fill)] w-px bg-gold transition-[height] duration-700 ease-[var(--ease-out-expo)]" />
      {ACTS.map((a, i) => (
        <a
          key={a.id}
          href={`/#${a.id}`}
          onClick={(e) => {
            const el = document.getElementById(a.id)
            if (!el) return
            e.preventDefault()
            scrollToTarget(a.id === 'top' ? 0 : el)
          }}
          aria-current={i === now ? 'location' : undefined}
          className="group/dot relative flex items-center gap-3 outline-none"
        >
          <i
            aria-hidden="true"
            className={cn(
              'relative block size-[14px] border transition-all duration-500',
              i < now && 'border-gold bg-gold/30',
              i === now ? 'border-gold bg-gold shadow-[0_0_14px_rgb(255_213_36/0.7)]' : i > now && 'border-[var(--line-strong)] bg-night',
            )}
          />
          <span
            className={cn(
              't-eyebrow whitespace-nowrap transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)]',
              flash === i ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0 group-hover/rail:translate-x-0 group-hover/rail:opacity-70 group-focus-visible/dot:opacity-100',
              i === now && 'text-gold',
            )}
          >
            {a.name}
          </span>
        </a>
      ))}
    </nav>
  )
}
