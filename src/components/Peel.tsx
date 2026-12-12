import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * A headline that peels in word by word (VIC ENP `src/components/Peel.tsx`). The words rise when an ancestor gets
 * `.in` (data-reveal), `.on` (a department cut) or the page gets `w-lit` (the hero). `mark` words are set in gold.
 */
export function Peel({ text, mark = [], className, delay = 0, split }: { text: string; mark?: string[]; className?: string; delay?: number; split?: boolean }) {
  const words = text.split(' ')
  return (
    <span className={cn('peel', split && 'split', className)} style={{ '--d': `${delay}ms` } as CSSProperties}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {words.map((w, i) => (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className="w">
              <span style={{ '--i': i } as CSSProperties} className={mark.includes(w.replace(/[.,]/g, '')) ? 'glow-gold' : undefined}>
                {w}
              </span>
            </span>
          </Fragment>
        ))}
      </span>
    </span>
  )
}

/** Lines that each peel as a block: for multi-line display titles. */
export function PeelLines({ lines, className }: { lines: ReactNode[]; className?: string }) {
  return (
    <span className={cn('peel', className)}>
      {lines.map((l, i) => (
        <span key={i} className="w block">
          <span style={{ '--i': i } as CSSProperties}>{l}</span>
        </span>
      ))}
    </span>
  )
}
