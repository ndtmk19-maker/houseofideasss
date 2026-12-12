import type { CSSProperties } from 'react'
import { ReviewForm } from '../components/Forms'
import { useClubData } from '../lib/data'

/**
 * Testimonials: every review the club accepted, in a slow vertical reel (the marquee turned upright), beside the
 * original site's "Review us" form. New reviews go to the same table and show once the club accepts them.
 */
export function Reviews() {
  const { reviews } = useClubData()
  const list = [...reviews].sort((a, b) => b.text.length - a.text.length)
  return (
    <section id="reviews" data-act="reviews" aria-labelledby="rv-title" className="relative py-[14vh]">
      <div className="shell grid gap-16 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div>
          <p className="t-eyebrow text-gold" data-reveal>
            08 — Reviews
          </p>
          <h2 id="rv-title" className="t-act mt-4 max-w-[10ch]" data-reveal style={{ '--d': '80ms' } as CSSProperties}>
            In our members' words
          </h2>
          <div className="mt-12 max-w-[30rem]" data-reveal style={{ '--d': '160ms' } as CSSProperties}>
            <p className="mb-8 text-mute">Been to a House of Ideas event, workshop or training? Leave a review.</p>
            <ReviewForm />
          </div>
        </div>
        <div className="marquee-box mask-y relative h-[78vh] overflow-hidden">
          <ul className="sr-only">
            {list.map((r) => (
              <li key={r.id}>
                “{r.text}” — {r.author}
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="flex flex-col animate-[reel_var(--dur)_linear_infinite] motion-reduce:animate-none" style={{ '--dur': `${list.length * 6}s` } as CSSProperties}>
            {[0, 1].map((copy) =>
              list.map((r, i) => (
                <blockquote key={`${copy}-${r.id}`} className="border-t hairline py-8 pr-4">
                  <p className={i % 3 === 0 ? 'font-display text-[clamp(22px,2.2vw,34px)] leading-[1.15] font-medium tracking-[-0.02em] text-white' : 'font-display text-[clamp(18px,1.6vw,24px)] leading-[1.25] text-bone/90'}>“{r.text}”</p>
                  <footer className="t-eyebrow mt-4 text-gold">{r.author}</footer>
                </blockquote>
              )),
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
