import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { world } from '../store'
import { startRung, type Tier } from '../tier'
import { usePointer } from './pointer'
import type { FromWorker, PhotoSample, State, ToWorker } from './protocol'
import { rasterSvg } from './raster'

/**
 * The mobile world host. Phones get the same world as desktop (World.tsx), but drawn by a worker into an OffscreenCanvas
 * (engine.worker.ts): three.js, the formations, the mesh sampling and the GPU's frame back-pressure all leave the main
 * thread, which keeps scrolling, taps and the page's own animations free. This component only lays out the canvas the
 * way React Three Fiber does, forwards the world store and the pointer, and runs the two samplers that need the DOM
 * (the department glyphs and the event poster, the same functions as desktop) in idle time.
 */
type Props = { tier: Exclude<Tier, 0>; onReady: () => void; onLit: () => void; onLost: () => void; onFail: () => void; onUnsupported: () => void; takeWorker: () => Worker }

/**
 * sample.ts samplePhoto, with the poster decoded off the main thread first (img.decode) instead of synchronously inside
 * drawImage: the same image element and the same canvas draw, so the same pixels.
 */
async function samplePhoto(src: string, points: number): Promise<PhotoSample> {
  const im = new Image()
  im.crossOrigin = 'anonymous'
  im.decoding = 'async'
  im.src = src
  await im.decode()
  // formations.ts photoGrid
  const aspect = im.naturalWidth / im.naturalHeight
  const rows = Math.max(1, Math.round(Math.sqrt(points / aspect)))
  const cols = Math.max(1, Math.round(rows * aspect))
  const c = document.createElement('canvas')
  c.width = cols
  c.height = rows
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(im, 0, 0, cols, rows)
  return { cols, rows, rgba: x.getImageData(0, 0, cols, rows).data }
}

const idle = (cb: () => void) => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 400 }) : setTimeout(cb, 1))

function snapshot(): State {
  return {
    act: world.act,
    progress: world.progress,
    hero: world.hero,
    covered: world.covered,
    frozen: world.frozen,
    hidden: document.visibilityState === 'hidden',
    pointer: { ...world.pointer },
    tap: world.tap,
    tapAt: { ...world.tapAt },
    wave: world.wave,
    pulse: world.pulse,
    photo: world.photo ? { ...world.photo } : null,
    photoSrc: world.photoSrc,
  }
}

function same(a: State, b: State) {
  return (
    a.act === b.act &&
    a.progress === b.progress &&
    a.hero === b.hero &&
    a.covered === b.covered &&
    a.frozen === b.frozen &&
    a.hidden === b.hidden &&
    a.pointer.x === b.pointer.x &&
    a.pointer.y === b.pointer.y &&
    a.pointer.on === b.pointer.on &&
    a.tap === b.tap &&
    a.tapAt.x === b.tapAt.x &&
    a.tapAt.y === b.tapAt.y &&
    a.wave === b.wave &&
    a.pulse === b.pulse &&
    a.photoSrc === b.photoSrc &&
    (a.photo === b.photo ||
      (!!a.photo && !!b.photo && a.photo.cx === b.photo.cx && a.photo.cy === b.photo.cy && a.photo.w === b.photo.w && a.photo.h === b.photo.h))
  )
}

export default function WorldMobile({ tier, onReady, onLit, onLost, onFail, onUnsupported, takeWorker }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const cb = useRef({ onReady, onLit, onLost, onFail, onUnsupported })
  cb.current = { onReady, onLit, onLost, onFail, onUnsupported }
  usePointer()

  useEffect(() => {
    const el = box.current
    if (!el) return
    const canvas = document.createElement('canvas')
    canvas.style.display = 'block'
    el.appendChild(canvas)
    const rect = el.getBoundingClientRect()
    // the canvas's CSS size follows its box in px, as R3F's gl.setSize does
    const style = (w: number, h: number) => ((canvas.style.width = `${w}px`), (canvas.style.height = `${h}px`))
    style(rect.width, rect.height)
    let off: OffscreenCanvas
    let worker: Worker
    try {
      off = canvas.transferControlToOffscreen()
      worker = takeWorker()
    } catch {
      canvas.remove()
      cb.current.onUnsupported()
      return
    }
    const send = (m: ToWorker, transfer: Transferable[] = []) => worker.postMessage(m, transfer)
    let sent = snapshot()
    send({ type: 'init', canvas: off, w: rect.width, h: rect.height, deviceDpr: devicePixelRatio, rung: startRung(tier), origin: performance.timeOrigin, state: sent }, [off])

    // the store, forwarded when it changes, on the ticker the scroll engine already runs
    const sync = () => {
      const next = snapshot()
      if (same(next, sent)) return
      sent = next
      send({ type: 'state', state: next })
    }
    gsap.ticker.add(sync)
    // the ticker sleeps with the tab, so visibility is sent at once
    document.addEventListener('visibilitychange', sync)

    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect()
      if (!r.width || !r.height) return
      style(r.width, r.height)
      send({ type: 'resize', w: r.width, h: r.height, deviceDpr: devicePixelRatio })
    })
    ro.observe(el)

    const gatherEl = document.getElementById('gather')
    let readyOnce = false
    let alive = true
    worker.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data
      if (m.type === 'gather') {
        if (!gatherEl) return
        if (gatherEl.dataset.state !== m.state) gatherEl.dataset.state = m.state
        gatherEl.style.setProperty('--g', m.g)
      } else if (m.type === 'glyph') {
        idle(() => {
          if (!alive) return
          rasterSvg(m.svg, m.size).then(
            (pixels) => alive && send({ type: 'glyph', key: m.key, gen: m.gen, k: m.k, pixels }, [pixels.buffer]),
            () => {},
          )
        })
      } else if (m.type === 'photo') {
        samplePhoto(m.src, m.points).then(
          (sample) => alive && send({ type: 'photo', sample }, [sample.rgba.buffer]),
          () => {},
        )
      } else if (m.type === 'ready') {
        readyOnce = true
        cb.current.onReady()
      } else if (m.type === 'lit') {
        world.lit = true
        cb.current.onLit()
      } else if (m.type === 'lost') cb.current.onLost()
      else if (m.type === 'unsupported') cb.current.onUnsupported()
      else if (m.type === 'error') {
        console.warn('House of Ideas: the 3D layer failed, showing the still page.', m.message)
        cb.current.onFail()
      }
    }
    worker.onerror = (e) => {
      e.preventDefault()
      // a worker that never drew falls back to the main-thread world; one that did drops to the still page, as desktop
      if (readyOnce) cb.current.onFail()
      else cb.current.onUnsupported()
    }
    return () => {
      alive = false
      gsap.ticker.remove(sync)
      document.removeEventListener('visibilitychange', sync)
      ro.disconnect()
      worker.terminate()
      canvas.remove()
    }
  }, [tier, takeWorker])

  // R3F's wrapper: the class carries the fixed placement and the fade-in
  return (
    <div className="world-canvas" aria-hidden="true" style={{ position: 'relative', width: '100%', height: '100%', overflow: 'hidden', pointerEvents: 'auto' }}>
      <div ref={box} style={{ width: '100%', height: '100%' }} />
    </div>
  )
}
