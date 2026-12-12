import { ArrowRight, Mouse } from 'lucide-react'
import { Link } from 'react-router'
import { LogoMark } from '../components/Logo'
import { Peel } from '../components/Peel'
import { CLUB } from '../config'

/**
 * Act 1. The headline is the club's own line ("Turning your ideas into projects"); behind it the field streams in and
 * gathers into the 3D logo, which then materialises as a solid (World). The copy waits for the gather (VIC's arrival),
 * the terminal prompt keeps the original site's voice. With no world (tier 0) the mark stands in as a still.
 */
export function Hero({ still }: { still: boolean }) {
  return (
    <section id="top" data-act="top" aria-labelledby="hero-title" className="hero-copy relative flex min-h-[100svh] flex-col justify-end max-lg:pt-[40svh]">
      {still && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-start justify-center pt-[14vh] lg:items-center lg:justify-end lg:pt-0 lg:pr-[10vw]">
          <div className="relative">
            <div className="absolute inset-[-30%] rounded-full bg-[radial-gradient(closest-side,rgb(127_17_224/0.45),transparent)]" />
            <LogoMark className="relative h-[34vh] w-auto lg:h-[58vh]" />
          </div>
        </div>
      )}
      <div className="shell relative pb-[max(48px,8vh)]">
        <p data-wait className="t-mono mb-6 flex flex-wrap items-center gap-x-2 text-lilac" style={{ '--d': '0ms' } as React.CSSProperties}>
          <span className="text-mute">user@houseofideas:~$</span>
          <span className="type">cat welcome.txt</span>
          <span className="caret" aria-hidden="true" />
        </p>
        <h1 id="hero-title" className="t-display max-w-[11.5ch] text-white [filter:drop-shadow(0_6px_22px_rgb(4_2_8/0.55))]">
          <Peel text="Turning your ideas into projects." mark={['ideas']} />
        </h1>
        <div className="mt-9 grid max-w-[520px] gap-8">
          <p data-wait className="t-lead text-bone/85" style={{ '--d': '500ms' } as React.CSSProperties}>
            {CLUB.name} is the scientific club of the {CLUB.university}: insightful events, engaging workshops and six departments run by students.
          </p>
          <div data-wait className="flex flex-wrap gap-3" style={{ '--d': '700ms' } as React.CSSProperties}>
            <Link to="/events" className="btn btn-gold">
              Our events <ArrowRight size={18} />
            </Link>
            <Link to="/workshops" className="btn bg-night/40 backdrop-blur-sm">
              All workshops <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
      <div id="gather" className="gather pointer-events-none absolute top-[calc(var(--bar)+var(--edge)+28px)] right-[var(--edge)] w-40 max-lg:hidden" aria-hidden="true">
        <p className="t-eyebrow mb-2 text-right text-mute">Gathering ideas</p>
        <div className="h-px bg-[var(--line)]">
          <div className="gather-bar h-px bg-gold" />
        </div>
      </div>
      <div data-wait className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-mute lg:flex" style={{ '--d': '1100ms' } as React.CSSProperties}>
        <Mouse size={18} strokeWidth={1.4} className="animate-bounce" />
        <span className="t-eyebrow">Scroll</span>
      </div>
    </section>
  )
}
