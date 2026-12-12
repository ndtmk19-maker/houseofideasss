import type { ReactNode } from 'react'
import { Peel } from '../components/Peel'

/** The top of an inner page: Micro Club's big light uppercase title over a hairline, peeling in. */
export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header data-act="page" className="shell pt-[calc(var(--bar)+var(--edge)+12vh)] pb-12">
      <p className="t-eyebrow text-gold" data-reveal>
        {eyebrow}
      </p>
      <h1 className="mt-5 font-display text-[length:var(--t-display)] leading-[0.9] font-light tracking-[-0.045em] text-white uppercase" data-reveal>
        <Peel text={title} className="in" />
      </h1>
      {children && (
        <div className="mt-10 flex flex-wrap items-end justify-between gap-6 border-b hairline pb-8" data-reveal>
          {children}
        </div>
      )}
    </header>
  )
}
