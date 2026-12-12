import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useSyncExternalStore } from 'react'
import { REDUCE } from '../lib/motion'
import { notify, world } from '../world/store'

// The scroll engine. Adapted from VIC ENP `src/scroll/smooth.ts`: Lenis smooths the wheel, GSAP's ticker drives Lenis's
// raf and Lenis's scroll events update ScrollTrigger, so the two share one clock. Each act (`[data-act]`) owns the world
// over one scroll range: a pinned act (`data-pin`) from its pin to its release, a flowing act while it holds the
// viewport's centre line. The act and its progress go into the world store; nothing re-renders per frame.

gsap.registerPlugin(ScrollTrigger)

type Range = { id: string; start: number; end: number; el: HTMLElement }
let ranges: Range[] = []
let lenis: Lenis | null = null

// Every scroll frame stays light: the opaque acts are measured with the ranges instead of read back from layout each
// frame, and the progress hairline gets its value directly instead of through a custom property on <html>, which
// restyled the whole document per frame.
let covers: { top: number; bottom: number }[] = []
let bars: HTMLElement[] = []

const abs = (el: Element) => el.getBoundingClientRect().top + scrollY

function measure() {
  const vh = innerHeight
  ranges = [...document.querySelectorAll<HTMLElement>('[data-act]')].map((el) => {
    const top = abs(el)
    if (el.hasAttribute('data-pin')) return { id: el.dataset.act!, start: top, end: top + el.offsetHeight - vh, el }
    return { id: el.dataset.act!, start: top - vh / 2, end: top + el.offsetHeight - vh / 2, el }
  })
  covers = [...document.querySelectorAll<HTMLElement>('[data-cover]')].map((el) => {
    const r = el.getBoundingClientRect()
    return { top: r.top + scrollY, bottom: r.bottom + scrollY }
  })
  bars = [...document.querySelectorAll<HTMLElement>('.progress')]
}

function follow() {
  const y = scrollY
  const vh = innerHeight
  world.hero = Math.min(1, Math.max(0, y / (vh * 0.8)))
  let cur: Range | null = null
  for (const r of ranges) if (y >= r.start - 1) cur = r
  world.act = cur?.id ?? 'top'
  world.progress = cur ? Math.min(1, Math.max(0, (y - cur.start) / Math.max(1, cur.end - cur.start))) : 0
  const doc = document.documentElement
  // an opaque act over the whole screen: the world rests
  world.covered = covers.some((c) => c.top - y <= 0 && c.bottom - y >= vh)
  if (!bars.length || bars.some((b) => !b.isConnected)) bars = [...document.querySelectorAll<HTMLElement>('.progress')]
  const v = String(y / Math.max(1, doc.scrollHeight - vh))
  for (const b of bars) b.style.setProperty('--scroll', v)
  notify()
}

export function refresh() {
  measure()
  ScrollTrigger.refresh()
  follow()
}

export function startScroll() {
  const reduce = matchMedia(REDUCE).matches
  if (!reduce) {
    lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 0.95, anchors: { offset: -24 }, prevent: (n) => !!n.closest?.('[role="dialog"], [data-lenis-prevent]') })
    lenis.on('scroll', () => {
      ScrollTrigger.update()
      follow()
    })
    const raf = (t: number) => lenis?.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    document.documentElement.classList.add('lenis')
    world.go = (y) => lenis?.scrollTo(y, { duration: 1.1 })
  } else world.go = (y) => scrollTo({ top: y })
  const onScroll = () => !lenis && follow()
  addEventListener('scroll', onScroll, { passive: true })
  const ro = new ResizeObserver(() => refresh())
  ro.observe(document.body)
  measure()
  follow()
  return () => {
    removeEventListener('scroll', onScroll)
    ro.disconnect()
    lenis?.destroy()
    lenis = null
    world.go = null
    document.documentElement.classList.remove('lenis')
  }
}

/** Scroll to an element or the top, through Lenis when it runs. */
export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  if (lenis) lenis.scrollTo(target, { immediate, offset: typeof target === 'number' ? 0 : -24, duration: 1.2 })
  else if (typeof target === 'number') scrollTo({ top: target })
  else (typeof target === 'string' ? document.querySelector(target) : target)?.scrollIntoView()
}

export const stopScroll = (stop: boolean) => (stop ? lenis?.stop() : lenis?.start())

const subscribe = (cb: () => void) => (world.listeners.add(cb), () => void world.listeners.delete(cb))
/** The act on screen, for the chrome and the rail (re-renders only when it changes). */
export const useAct = () => useSyncExternalStore(subscribe, () => world.act, () => 'top')
/** A value derived from the store, re-rendering only when the value changes. */
export function useWorld<T>(read: () => T) {
  return useSyncExternalStore(subscribe, read, read)
}
