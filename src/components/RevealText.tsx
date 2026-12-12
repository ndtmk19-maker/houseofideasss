import { motion, useScroll, type MotionStyle } from 'motion/react'
import { useRef, type CSSProperties } from 'react'
import { useReducedMotion } from '../lib/motion'

/**
 * Paragraph typed in character by character as it scrolls into view. Ported from Micro Club
 * `src/components/about/reveal-text.tsx`: the scroll progress is one `--reveal` CSS variable and each character derives
 * its opacity from it and its position `--i`, so no per-character JS runs while scrolling. Screen readers get the text.
 */
export function RevealText({ text, className, style, offset = ['start 0.9', 'end 0.55'] }: { text: string; className?: string; style?: CSSProperties; offset?: [string, string] }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const reduce = useReducedMotion()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { scrollYProgress } = useScroll({ target: ref, offset: offset as any })
  const chars = Array.from(text)
  return (
    <motion.p ref={ref} style={{ ...style, '--reveal': reduce ? 1 : scrollYProgress } as MotionStyle} className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {chars.map((c, i) => (
          <span key={i} className="rv-char" style={{ '--i': i / chars.length } as CSSProperties}>
            {c}
          </span>
        ))}
      </span>
    </motion.p>
  )
}
