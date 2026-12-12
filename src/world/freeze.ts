import { useEffect } from 'react'
import { notify, world } from './store'

/**
 * A still background for one page: once the world has gathered and eased into the page's look, it stops drawing and
 * holds that frame (no render loop, no pointer response), and the film grain stops shifting. A resize lets it redraw
 * for a moment, since resizing a canvas clears it. Everything resumes when the page unmounts.
 */
export function useFrozenWorld() {
  useEffect(() => {
    const html = document.documentElement
    let t = 0
    let gone = false
    const set = (on: boolean) => {
      if (world.frozen === on) return
      world.frozen = on
      html.classList.toggle('w-frozen', on)
      notify()
    }
    // freeze 1.5 s after the world is lit, so the last frame is the settled one
    const arm = (ms: number) => {
      clearTimeout(t)
      t = window.setTimeout(() => {
        if (gone) return
        if (world.lit || !html.classList.contains('w-on')) set(true)
        else arm(400)
      }, ms)
    }
    const onResize = () => {
      set(false)
      arm(900)
    }
    arm(1500)
    addEventListener('resize', onResize)
    return () => {
      gone = true
      clearTimeout(t)
      removeEventListener('resize', onResize)
      set(false)
    }
  }, [])
}
