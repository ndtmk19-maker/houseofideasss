import { REDUCE } from '../lib/motion'
import { notify, world } from '../world/store'

// Mobile-only scroll engine: zero GSAP, zero ScrollTrigger, zero Lenis, zero per-scroll DOM queries or reflows.
// Caches all [data-act] and [data-cover] bounds inside measure() and updates the world store via a single rAF-coalesced
// scroll handler, keeping the exact same `world` state contract as smooth.ts.

type Range = { id: string; start: number; end: number }
type CoverRange = { top: number; bottom: number }

let ranges: Range[] = []
let covers: CoverRange[] = []
let cachedVh = 844
let cachedMaxScroll = 1
let lastScrollProp = ''
let scrollRaf = 0
let refreshRaf = 0
let reduceMotion = false

function measure() {
  const y = scrollY
  const vh = innerHeight
  cachedVh = vh
  const doc = document.documentElement
  cachedMaxScroll = Math.max(1, doc.scrollHeight - vh)

  const acts = document.querySelectorAll<HTMLElement>('[data-act]')
  const nextRanges: Range[] = new Array(acts.length)
  for (let i = 0; i < acts.length; i++) {
    const el = acts[i]
    const top = el.getBoundingClientRect().top + y
    if (el.hasAttribute('data-pin')) {
      nextRanges[i] = { id: el.dataset.act!, start: top, end: top + el.offsetHeight - vh }
    } else {
      nextRanges[i] = { id: el.dataset.act!, start: top - vh / 2, end: top + el.offsetHeight - vh / 2 }
    }
  }
  ranges = nextRanges

  const coverEls = document.querySelectorAll<HTMLElement>('[data-cover]')
  const nextCovers: CoverRange[] = new Array(coverEls.length)
  for (let i = 0; i < coverEls.length; i++) {
    const el = coverEls[i]
    const r = el.getBoundingClientRect()
    nextCovers[i] = { top: r.top + y, bottom: r.bottom + y }
  }
  covers = nextCovers
}

function follow() {
  const y = scrollY
  const vh = cachedVh
  world.hero = Math.min(1, Math.max(0, y / (vh * 0.8)))

  let cur: Range | null = null
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i]
    if (y >= r.start - 1) cur = r
  }
  world.act = cur ? cur.id : 'top'
  world.progress = cur ? Math.min(1, Math.max(0, (y - cur.start) / Math.max(1, cur.end - cur.start))) : 0

  let covered = false
  for (let i = 0; i < covers.length; i++) {
    const c = covers[i]
    if (c.top <= y && c.bottom >= y + vh) {
      covered = true
      break
    }
  }
  world.covered = covered

  const scrollProp = (y / cachedMaxScroll).toFixed(4)
  if (scrollProp !== lastScrollProp) {
    lastScrollProp = scrollProp
    document.documentElement.style.setProperty('--scroll', scrollProp)
  }
  notify()
}

export function refresh() {
  if (refreshRaf) return
  refreshRaf = requestAnimationFrame(() => {
    refreshRaf = 0
    measure()
    follow()
  })
}

export function startScroll() {
  const mq = matchMedia(REDUCE)
  reduceMotion = mq.matches
  const onMq = () => {
    reduceMotion = mq.matches
    world.go = (y) => scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' })
  }
  mq.addEventListener('change', onMq)
  world.go = (y) => scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' })

  const onScroll = () => {
    if (scrollRaf) return
    scrollRaf = requestAnimationFrame(() => {
      scrollRaf = 0
      follow()
    })
  }
  addEventListener('scroll', onScroll, { passive: true })
  addEventListener('resize', refresh, { passive: true })

  const ro = new ResizeObserver(() => {
    if (!document.querySelector('[data-hydrating]')) refresh()
  })
  ro.observe(document.body)

  measure()
  follow()

  return () => {
    mq.removeEventListener('change', onMq)
    removeEventListener('scroll', onScroll)
    removeEventListener('resize', refresh)
    ro.disconnect()
    if (scrollRaf) cancelAnimationFrame(scrollRaf)
    if (refreshRaf) cancelAnimationFrame(refreshRaf)
    scrollRaf = 0
    refreshRaf = 0
    world.go = null
    document.documentElement.classList.remove('mobile-scroll-lock')
  }
}

export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  const behavior: ScrollBehavior = immediate || reduceMotion ? 'auto' : 'smooth'
  if (typeof target === 'number') {
    scrollTo({ top: target, behavior })
    return
  }
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
  if (!el) return
  const y = Math.max(0, el.getBoundingClientRect().top + scrollY - 24)
  scrollTo({ top: y, behavior })
}

export function stopScroll(stop: boolean) {
  document.documentElement.classList.toggle('mobile-scroll-lock', stop)
}
