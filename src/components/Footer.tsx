import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { CLUB, NAV, SOCIALS } from '../config'
import { scrollToTarget } from '../scroll/runtime'
import { LogoMark } from './Logo'

/** Micro Club's footer grid (site-footer: hairline tiles for contact and socials), in the night of the page. */
export function Footer() {
  return (
    <footer className="relative z-[2] border-t hairline bg-night/85 backdrop-blur-md">
      <div className="shell grid gap-px py-0 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1fr]">
        <div className="flex flex-col justify-between gap-10 py-10 pr-8">
          <div className="flex items-center gap-4">
            <LogoMark className="h-16 w-auto" />
            <div>
              <p className="font-display text-xl font-light tracking-[-0.02em] uppercase">{CLUB.name}</p>
              <a href={CLUB.universityUrl} target="_blank" rel="noopener noreferrer" className="t-eyebrow text-mute hover:text-gold">
                {CLUB.university}
              </a>
            </div>
          </div>
          <p className="max-w-[22rem] text-sm text-mute">{CLUB.tagline}.</p>
        </div>
        <nav aria-label="Footer" className="border-t hairline py-10 md:border-t-0 lg:border-l lg:pl-8">
          <p className="t-eyebrow mb-4 text-mute">Explore</p>
          <ul className="grid gap-2">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link to={n.href} className="hover:text-gold">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="border-t hairline py-10 lg:border-t-0 lg:border-l lg:pl-8">
          <p className="t-eyebrow mb-4 text-mute">Contact</p>
          <a href={`mailto:${CLUB.email}`} className="block break-all hover:text-gold">
            {CLUB.email}
          </a>
          <a href={CLUB.whatsapp} className="mt-2 block hover:text-gold">
            {CLUB.phone}
          </a>
        </div>
        <div className="border-t hairline py-10 md:border-l md:pl-8 lg:border-t-0">
          <p className="t-eyebrow mb-4 text-mute">Follow</p>
          <ul className="grid gap-2">
            {SOCIALS.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-2 hover:text-gold">
                  {s.name} <ArrowUpRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t hairline">
        <div className="shell flex flex-wrap items-center justify-between gap-4 py-5 text-xs text-mute">
          <p>© {new Date().getFullYear()} {CLUB.name}. All rights reserved.</p>
          <p>
            Original platform by{' '}
            <a href="https://github.com/bilelBoulhia" className="underline-offset-4 hover:text-gold hover:underline">
              Bilel
            </a>
          </p>
          <button type="button" onClick={() => scrollToTarget(0)} className="inline-flex items-center gap-2 hover:text-gold">
            Back to top <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  )
}
