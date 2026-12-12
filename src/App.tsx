import { Component, lazy, Suspense, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { Chrome } from './components/Chrome'
import { Footer } from './components/Footer'
import { IS_MOBILE } from './lib/device'
import { useMedia } from './lib/motion'
import Home from './pages/Home'
import { refresh, scrollToTarget, startScroll } from './scroll/runtime'
import { detectTier, type Tier } from './world/tier'

// Two layers (VIC ENP docs/architecture.md): the content layer is plain DOM and works on its own, with the 3D chunk
// missing, with WebGL off, with reduced motion; the world layer is one lazy canvas fixed behind it, requested on the
// frame after first paint, fading in once its first frame is drawn.

/** A world that fails drops the page to tier 0; the content never notices. */
class WorldBoundary extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(e: unknown) {
    console.warn('House of Ideas: the 3D layer failed, showing the still page.', e)
    this.props.onFail()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

const World = lazy(() => (IS_MOBILE ? import('./world/World.mobile') : import('./world/World')))
const Rail = lazy(() => import('./components/Rail').then((m) => ({ default: m.Rail })))
const CursorBadge = lazy(() => import('./components/CursorBadge').then((m) => ({ default: m.CursorBadge })))

const EventsPage = lazy(() => import('./pages/EventsPage'))
const EventPage = lazy(() => import('./pages/EventPage'))
const WorkshopsPage = lazy(() => import('./pages/WorkshopsPage'))
const NotFound = lazy(() => import('./pages/NotFound'))

const TIER = detectTier()

if (typeof window !== 'undefined') {
  document.documentElement.classList.toggle('is-mobile', IS_MOBILE)
  if (IS_MOBILE && TIER > 0) {
    // Collapse the 3-hop network waterfall on mobile by prefetching the WebGL engine and 3D logo GLB in parallel.
    void import('./world/World.mobile')
    void import('./world/model').then((m) => m.loadLogoModel())
  } else if (!IS_MOBILE) {
    void import('./components/Rail')
    void import('./components/CursorBadge')
  }
}

function useReveal(key: string) {
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.classList.add('in')
          io.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -8% 0px' },
    )
    const scan = () => document.querySelectorAll('[data-reveal]:not(.in)').forEach((el) => io.observe(el))
    scan()
    const mo = new MutationObserver(() => scan())
    const main = document.getElementById('main')
    if (main) mo.observe(main, { childList: true, subtree: true })
    return () => {
      io.disconnect()
      mo.disconnect()
    }
  }, [key])
}

function Routed({ tier }: { tier: Tier }) {
  const { pathname, hash } = useLocation()
  const showRail = useMedia('(min-width: 1024px)')
  const mounted = useRef(false)
  useReveal(pathname)
  useLayoutEffect(() => {
    if (hash) {
      mounted.current = true
      const t = setTimeout(() => {
        const el = document.getElementById(hash.slice(1))
        if (el) scrollToTarget(el)
      }, 60)
      return () => clearTimeout(t)
    }
    if (!mounted.current) {
      mounted.current = true
      if (!IS_MOBILE) requestAnimationFrame(() => refresh())
      return
    }
    scrollToTarget(0, true)
    if (!IS_MOBILE) requestAnimationFrame(() => refresh())
  }, [pathname, hash])
  const home = pathname === '/' || pathname === ''
  return (
    <>
      <Chrome />
      {home && (!IS_MOBILE || showRail) && (
        <Suspense fallback={null}>
          <Rail />
        </Suspense>
      )}
      <main id="main" className="content">
        <Suspense fallback={<div className="min-h-[100svh]" />}>
          <Routes>
            <Route path="/" element={<Home still={tier === 0} />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/events/:id" element={<EventPage />} />
            <Route path="/workshops" element={<WorkshopsPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  const [tier, setTier] = useState<Tier>(TIER)
  const [mount, setMount] = useState(false)
  const canHover = useMedia('(any-hover: hover)')

  useEffect(() => {
    const html = document.documentElement
    html.classList.toggle('w-on', tier > 0)
    html.classList.toggle('no-motion', matchMedia('(prefers-reduced-motion: reduce)').matches)
    if (tier === 0) html.classList.add('w-lit')
    // the hero's copy waits for the logo to gather, at most a few seconds
    const t = setTimeout(() => html.classList.add('w-lit'), tier === 0 ? 0 : 4200)
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setMount(true)))
    return () => (clearTimeout(t), cancelAnimationFrame(raf))
  }, [tier])

  useEffect(() => startScroll(), [])

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <a href="#main" className="sr-only z-[90] bg-gold px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {tier > 0 && mount && (
        <WorldBoundary onFail={() => setTier(0)}>
          <Suspense fallback={null}>
            <World
              tier={tier as 1 | 2}
              onReady={() => document.documentElement.classList.add('w-ready')}
              onLit={() => document.documentElement.classList.add('w-lit')}
              onLost={() => setTier(0)}
            />
          </Suspense>
        </WorldBoundary>
      )}
      <div className="fx vignette" aria-hidden="true" />
      <div className="fx grain" aria-hidden="true" />
      <Routed tier={tier} />
      {(!IS_MOBILE || canHover) && (
        <Suspense fallback={null}>
          <CursorBadge />
        </Suspense>
      )}
    </BrowserRouter>
  )
}
