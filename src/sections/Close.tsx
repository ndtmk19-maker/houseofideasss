import type { CSSProperties } from 'react'
import { NewsletterForm } from '../components/Forms'
import { LogoMark } from '../components/Logo'

/**
 * The close. The idea cloud regathers into the logo and the solid model returns (World), the words set under it as
 * the Blender file sets them (TXT_Word_HOUSE, TXT_Word_OF, TXT_Word_IDEAS). The newsletter is the original site's;
 * a confirmed subscription sends VIC's ring of light through the field.
 */
export function Close({ still }: { still: boolean }) {
  return (
    <section id="contact" data-act="close" aria-labelledby="close-title" className="relative">
      <div className="shell grid min-h-[110svh] items-center gap-14 pt-[16vh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div>
          <p className="t-eyebrow text-gold" data-reveal>
            09 — Stay in the loop
          </p>
          <h2 id="close-title" className="t-display mt-5 max-w-[13ch] !text-[length:clamp(40px,5.8vw,92px)] text-white [filter:drop-shadow(0_6px_22px_rgb(4_2_8/0.55))]" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
            Get updates about upcoming events
          </h2>
          <p className="t-lead mt-6 max-w-[30rem] text-bone/80" data-reveal style={{ '--d': '160ms' } as CSSProperties}>
            Subscribe to our newsletter to get the latest updates about upcoming events and workshops.
          </p>
          <div className="mt-10 max-w-[36rem]" data-reveal style={{ '--d': '240ms' } as CSSProperties}>
            <NewsletterForm />
          </div>
        </div>
        {still && <LogoMark className="mx-auto h-[46vh] w-auto max-lg:hidden" />}
      </div>
      <p aria-hidden="true" className="t-mega shell overflow-hidden !text-[clamp(40px,9.6vw,184px)] pt-[6vh] pb-[4vh] text-center whitespace-nowrap text-white/90" data-reveal>
        House <span className="text-gold">of</span> Ideas
      </p>
    </section>
  )
}
