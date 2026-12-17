import { Component, lazy, Suspense, type ReactNode, useEffect, useLayoutEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router'
import { Chrome } from './components/Chrome'
import { CursorBadge } from './components/CursorBadge'
import { Footer } from './components/Footer'
import { Rail } from './components/Rail'
import EventPage from './pages/EventPage'
import EventsPage from './pages/EventsPage'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import WorkshopsPage from './pages/WorkshopsPage'
import { PHONE, usePauseOffscreen } from './lib/phone'
import { isReduced } from './lib/motion'
import { refresh, scrollToTarget, startScroll } from './scroll/smooth'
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

const World = lazy(() => import('./world/World'))
// Phones (tier 1) draw the same world from a worker (world/offscreen) so the main thread stays free; desktop keeps
// World.tsx as is. Each loads only its own chunk; a phone whose browser cannot run WebGL in a worker falls back to World.
const WorldMobile = lazy(() => import('./world/offscreen/WorldMobile'))
const TIER = detectTier()
// The phone's world worker is spawned the moment the world is requested, alongside its small host chunk rather than
// after it, so the phone's world starts as early as the desktop one does.
let earlyWorker: Worker | null = null
const spawnWorld = () => new Worker(new URL('./world/offscreen/engine.worker.ts', import.meta.url), { type: 'module' })
const takeWorker = () => {
  const w = earlyWorker ?? spawnWorld()
  earlyWorker = null
  return w
}
const OFFSCREEN = typeof Worker !== 'undefined' && typeof HTMLCanvasElement !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype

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
  useReveal(pathname)
  usePauseOffscreen(pathname)
  useLayoutEffect(() => {
    if (hash) {
      const t = setTimeout(() => {
        const el = document.getElementById(hash.slice(1))
        if (el) scrollToTarget(el)
      }, 60)
      return () => clearTimeout(t)
    }
    scrollToTarget(0, true)
    requestAnimationFrame(() => refresh())
  }, [pathname, hash])
  const home = pathname === '/' || pathname === ''
  return (
    <>
      <Chrome />
      {home && <Rail />}
      <main id="main" className="content">
        <Routes>
          <Route path="/" element={<Home still={tier === 0} />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:id" element={<EventPage />} />
          <Route path="/workshops" element={<WorkshopsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}

export default function App() {
  const [tier, setTier] = useState<Tier>(TIER)
  const [offscreen, setOffscreen] = useState((PHONE ? TIER > 0 : TIER === 1) && OFFSCREEN)
  const [mount, setMount] = useState(false)

  useEffect(() => {
    const html = document.documentElement
    html.classList.toggle('w-on', tier > 0)
    html.classList.toggle('no-motion', isReduced())
    if (tier === 0) html.classList.add('w-lit')
    // the hero's copy waits for the logo to gather, at most a few seconds
    const t = setTimeout(() => html.classList.add('w-lit'), tier === 0 ? 0 : 4200)
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if ((PHONE ? tier > 0 : tier === 1) && offscreen && !earlyWorker) earlyWorker = spawnWorld()
        setMount(true)
      }),
    )
    return () => {
      clearTimeout(t)
      cancelAnimationFrame(raf)
      // a worker spawned for a world that never mounted (the page dropped to the still tier) is let go
      earlyWorker?.terminate()
      earlyWorker = null
    }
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
          {offscreen ? (
            <WorldMobile
              tier={tier as 1 | 2}
              onReady={() => document.documentElement.classList.add('w-ready')}
              onLit={() => document.documentElement.classList.add('w-lit')}
              onLost={() => setTier(0)}
              onFail={() => setTier(0)}
              onUnsupported={() => setOffscreen(false)}
              takeWorker={takeWorker}
            />
          ) : (
            <World
              tier={tier as 1 | 2}
              onReady={() => document.documentElement.classList.add('w-ready')}
              onLit={() => document.documentElement.classList.add('w-lit')}
              onLost={() => setTier(0)}
            />
          )}
        </Suspense>
        </WorldBoundary>
      )}
      <div className="fx vignette" aria-hidden="true" />
      <div className="fx grain" aria-hidden="true" />
      <Routed tier={tier} />
      <CursorBadge />
    </BrowserRouter>
  )
}
