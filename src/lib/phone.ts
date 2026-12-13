import { useEffect } from 'react'

/**
 * Phones, by the same rule the world's tiers use (src/world/tier.ts): a narrow screen or a coarse pointer. Read once,
 * like the tier, so rotating a phone never swaps code paths mid-visit.
 */
export const PHONE =
  typeof matchMedia !== 'undefined' &&
  (matchMedia('(max-width: 767px)').matches ||
    (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches))

/**
 * On phones, the endless loops (the partners' marquee rows, the reviews' reel) wait while their box is well off screen.
 * Chrome only hands such an animation to the compositor near the viewport; elsewhere it ticks it on the main thread
 * with a full re-layerisation every frame. They start again half a screen before they come into view, at the same
 * speed, so only the arbitrary point they resume from differs. No effect off phones.
 */
export function usePauseOffscreen(key: string) {
  useEffect(() => {
    if (!PHONE) return
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.target.toggleAttribute('data-off', !e.isIntersecting)), { rootMargin: '50% 0px' })
    const seen = new WeakSet<Element>()
    const scan = () =>
      document.querySelectorAll('.marquee-box').forEach((el) => {
        if (seen.has(el)) return
        seen.add(el)
        io.observe(el)
      })
    scan()
    const mo = new MutationObserver(scan)
    const main = document.getElementById('main')
    if (main) mo.observe(main, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [key])
}
