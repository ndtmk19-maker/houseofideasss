import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { stopScroll } from '../scroll/runtime'

/** A modal panel that wipes in from the right (Micro Club's dialog motion), Escape and backdrop to close, focus kept inside. */
export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const back = document.activeElement as HTMLElement | null
    stopScroll(true)
    panel.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab' || !panel.current) return
      const f = panel.current.querySelectorAll<HTMLElement>('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])')
      if (!f.length) return
      const first = f[0]
      const last = f[f.length - 1]
      if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
    }
    addEventListener('keydown', key)
    return () => {
      removeEventListener('keydown', key)
      stopScroll(false)
      back?.focus()
    }
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={title} data-lenis-prevent>
      <button aria-label="Close" className="absolute inset-0 bg-night/70 backdrop-blur-[2px] animate-[fade_.4s_ease-out]" onClick={onClose} tabIndex={-1} />
      <div
        ref={panel}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-full max-w-[640px] flex-col overflow-y-auto border-l hairline bg-night-up outline-none animate-[wipe_.7s_var(--ease-out-expo)]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b hairline bg-night-up/95 px-6 py-4 backdrop-blur">
          <p className="t-eyebrow text-mute">{title}</p>
          <button onClick={onClose} className="grid size-10 place-items-center border hairline hover:bg-bone hover:text-ink" aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-8 sm:px-10">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
