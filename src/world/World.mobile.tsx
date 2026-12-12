import { useEffect, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  Group,
  Matrix3,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  PMREMGenerator,
  PerspectiveCamera,
  Plane,
  PointLight,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { DEPARTMENTS } from '../content/departments'
import { heroPlacement, random } from './cloud'
import {
  CAM_Z,
  halfWidth,
  logoPlacement,
  photoGrid,
  type Formation,
  type Layout,
  type Rect,
} from './formations'
import { arriveFast, bedFast, cloudFast, horizonFast } from './formations.fast'
import { GLYPHS, type GlyphKey } from './glyphs'
import { watchLoop, type Loop } from './loop'
import { loadLogoModel } from './model'
import { ring, watchTaps } from './ripple'
import { DEPTS, score, type Key } from './score'
import { world } from './store'
import { BUDGET, LADDER, nextRung, startRung, type Tier } from './tier'
import type { RawMeshPart, WorkerIn, WorkerOut } from './worker.mobile'

export type WorldProps = { tier: Exclude<Tier, 0>; onReady: () => void; onLit: () => void; onLost: () => void }

const GATHER = 2.6
const LIGHT = 0.9
const damp = (from: number, to: number, k: number, dt: number) => from + (to - from) * (1 - Math.exp(-k * dt))

const fieldVertex = /* glsl */ `
  attribute vec4 aA, aB, cA, cB, aR;
  uniform float uMix, uStag, uTime, uDrift, uPx, uScale, uLean, uFlash, uDim, uWave, uWaveR, uWaveK, uWaveP;
  uniform vec2 uPar, uPtr; uniform vec3 uPivot, uWaveO; uniform mat3 uRot;
  varying vec3 vC; varying float vA;
  void main() {
    float t = clamp((uMix - aR.x * uStag) / (1. - uStag + 1e-4), 0., 1.); t = t * t * (3. - 2. * t);
    vec4 P = mix(aA, aB, t); vec4 C = mix(cA, cB, t);
    vec3 p = P.xyz;
    p += vec3(sin(aR.y * 6.28 + uTime), cos(aR.z * 6.28), sin(aR.w * 6.28)) * sin(t * 3.14159) * .9;
    p += vec3(sin(uTime * .3 + aR.y * 6.28), cos(uTime * .25 + aR.z * 6.28), sin(uTime * .2 + aR.w * 6.28)) * .12 * uDrift;
    p = uPivot + uRot * (p - uPivot);
    float near = clamp((p.z + 6.) / 12., 0., 1.);
    p.xy += uPar * (near - .4) * 1.4 * uLean;
    vec2 dv = uPtr - p.xy; p.xy += dv * exp(-dot(dv, dv) / 9.68) * .3 * uLean;
    float glow = uWave >= 0. ? exp(-pow((length(p.xy - uWaveO.xy) - uWave * uWaveR) * 1.6, 2.)) * uWaveK : 0.;
    p.xy += normalize(p.xy - uWaveO.xy + 1e-4) * glow * uWaveP;
    vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
    float cap = max(3., P.w * 1.35);
    gl_PointSize = clamp(P.w * (1. + glow * .9) * uPx * (uScale / -mv.z) * .09, 1., (cap + glow * 4.) * uPx);
    vC = mix(C.rgb, vec3(1.), max(uFlash, glow * .5));
    vA = C.a * uDim * (1. + glow * 1.4);
    if (vA < .003) gl_PointSize = 0.;
  }`

const fieldFragment = /* glsl */ `
  varying vec3 vC; varying float vA;
  void main() { float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; gl_FragColor = vec4(vC, vA * (1. - d * d)); }`

const countOf = (k: Key, b: { hero: number; cuts: number; peak: number }) =>
  k === 'photo' ? b.peak : k.startsWith('dept') || k === 'house' || k === 'horizon' ? b.cuts : b.hero

function makeField(n: number) {
  const g = new BufferGeometry()
  const attr = (name: string) => {
    const a = new BufferAttribute(new Float32Array(n * 4), 4)
    a.setUsage(DynamicDrawUsage)
    g.setAttribute(name, a)
    return a
  }
  const slots = { aA: attr('aA'), aB: attr('aB'), cA: attr('cA'), cB: attr('cB') }
  g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3))
  const rnd = random(7)
  const ar = new Float32Array(n * 4)
  for (let i = 0; i < ar.length; i++) ar[i] = rnd()
  g.setAttribute('aR', new BufferAttribute(ar, 4))
  const mat = new ShaderMaterial({
    uniforms: {
      uMix: { value: 0 },
      uStag: { value: 0 },
      uTime: { value: 0 },
      uDrift: { value: 1 },
      uPx: { value: 1 },
      uScale: { value: 600 },
      uLean: { value: 0 },
      uFlash: { value: 0 },
      uDim: { value: 1 },
      uWave: { value: -1 },
      uWaveR: { value: 14 },
      uWaveK: { value: 1 },
      uWaveP: { value: 0 },
      uPar: { value: new Vector2() },
      uPtr: { value: new Vector2(99, 99) },
      uPivot: { value: new Vector3() },
      uWaveO: { value: new Vector3() },
      uRot: { value: new Matrix3() },
    },
    vertexShader: fieldVertex,
    fragmentShader: fieldFragment,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const points = new Points(g, mat)
  points.frustumCulled = false
  points.renderOrder = 2
  return { points, mat, slots, n, keys: { a: '', b: '' }, dispose: () => (g.dispose(), mat.dispose()) }
}

function rasterizeGlyphPixels(key: GlyphKey | 'house'): Promise<Uint8ClampedArray> {
  return new Promise((resolve, reject) => {
    const inner =
      key === 'house'
        ? '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
        : GLYPHS[key]
    const S = 360
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="-1 -1 26 26" fill="none" stroke="#fff" stroke-width="${key === 'house' ? 1.5 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => {
      const c = document.createElement('canvas')
      c.width = S
      c.height = S
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return reject(new Error('no ctx'))
      ctx.drawImage(im, 0, 0, S, S)
      resolve(ctx.getImageData(0, 0, S, S).data)
    }
    im.onerror = reject
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

function loadPhotoPixels(src: string, points: number): Promise<{ cols: number; rows: number; rgba: Uint8ClampedArray }> {
  return new Promise((resolve, reject) => {
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.decoding = 'async'
    im.onload = () => {
      const { cols, rows } = photoGrid(points, im.naturalWidth / im.naturalHeight)
      const c = document.createElement('canvas')
      c.width = cols
      c.height = rows
      const ctx = c.getContext('2d', { willReadFrequently: true })
      if (!ctx) return reject(new Error('no ctx'))
      ctx.drawImage(im, 0, 0, cols, rows)
      resolve({ cols, rows, rgba: ctx.getImageData(0, 0, cols, rows).data })
    }
    im.onerror = reject
    im.src = src
  })
}

export default function WorldMobile({ tier, onReady, onLit, onLost }: WorldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const cbRef = useRef({ onReady, onLit, onLost })
  cbRef.current = { onReady, onLit, onLost }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let dead = false

    let rung = startRung(tier)
    const { budget, dpr: initDpr } = LADDER[rung]
    const B = BUDGET[budget]
    let currentDpr = Math.min(devicePixelRatio, initDpr)

    const gl = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      stencil: false,
    })
    gl.debug.checkShaderErrors = false
    gl.setClearColor(0x000000, 0)
    gl.setPixelRatio(currentDpr)

    let vw = innerWidth
    let vh = innerHeight
    gl.setSize(vw, vh, false)

    const camera = new PerspectiveCamera(45, vw / Math.max(1, vh), 0.1, 140)
    camera.position.set(0, 0, CAM_Z)
    const scene = new Scene()

    const onContextLost = (e: Event) => {
      e.preventDefault()
      cbRef.current.onLost()
    }
    canvas.addEventListener('webglcontextlost', onContextLost, { once: true })

    const f = makeField(B.peak)
    scene.add(f.points)

    const cache = new Map<string, Formation>()
    const pendingBuilds = new Set<string>()
    let layout: Layout = { phone: vw < 768, w: vw, h: vh }
    let layoutKey = `${layout.phone}:${layout.w}:${layout.h}:0:0:0:0`

    // Pre-seed 'arrive' synchronously (<1ms, zero allocations) so frame 1 starts immediately; 'cloud' is built in worker.
    cache.set('arrive', arriveFast(f.n, B.hero, layout))

    let meshReady = false
    let photoReady = false
    let photoReqSrc = ''
    const glyphReadyMap: Record<string, boolean> = {}
    let glyphsStarted = false

    const worker = new Worker(new URL('./worker.mobile.ts', import.meta.url), { type: 'module' })
    worker.postMessage({ type: 'init', layout, budget: B, n: B.peak } satisfies WorkerIn)

    const requestBuild = (key: Key) => {
      const tag = `${layoutKey}:${key}`
      if (cache.has(key) || pendingBuilds.has(tag)) return
      pendingBuilds.add(tag)
      worker.postMessage({ type: 'build', key, layoutKey, rect: world.photo } satisfies WorkerIn)
    }

    // Staggered glyph pixel fallback queue (runs at most 1 SVG rasterization per idle slot if worker lacks SVG createImageBitmap)
    const pixelQueue: { key: GlyphKey | 'house'; k: number }[] = []
    let pixelRunning = false
    const pumpPixels = () => {
      if (dead || pixelRunning || !pixelQueue.length) return
      pixelRunning = true
      const next = pixelQueue.shift()!
      const run = () => {
        if (dead) return
        rasterizeGlyphPixels(next.key).then(
          (data) => {
            pixelRunning = false
            if (dead) return
            worker.postMessage({ type: 'glyphPixels', key: next.key, size: 360, data, k: next.k } satisfies WorkerIn, [data.buffer])
            if (pixelQueue.length) setTimeout(pumpPixels, 16)
          },
          () => {
            pixelRunning = false
            if (!dead && pixelQueue.length) setTimeout(pumpPixels, 16)
          },
        )
      }
      if ('requestIdleCallback' in window) {
        ;(window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => void }).requestIdleCallback(run, { timeout: 200 })
      } else {
        setTimeout(run, 0)
      }
    }

    worker.onmessage = (ev: MessageEvent<WorkerOut>) => {
      if (dead) return
      const m = ev.data
      if (m.type === 'meshReady') {
        meshReady = true
        requestBuild('logo')
        requestBuild('bed')
        requestBuild('tight')
        requestBuild('horizon')
      } else if (m.type === 'glyphReady') {
        glyphReadyMap[m.key] = true
        const fk = (m.key === 'house' ? 'house' : `dept-${m.key}`) as Key
        cache.delete(fk)
        requestBuild(fk)
      } else if (m.type === 'needGlyphPixels') {
        pixelQueue.push({ key: m.key, k: m.k })
        pumpPixels()
      } else if (m.type === 'formation') {
        pendingBuilds.delete(`${m.layoutKey}:${m.key}`)
        if (m.layoutKey !== layoutKey) return
        cache.set(m.key, { pos: m.pos, col: m.col, count: m.count })
        if (m.key === f.keys.a) f.keys.a = ''
        if (m.key === f.keys.b) f.keys.b = ''
      }
    }

    // Staged non-blocking solid logo preparation across separate frames during the 2.6s gather window
    let logoModel: { root: Group; height: number; mid: number } | null = null
    let solidStage: 0 | 1 | 2 | 3 | 4 = 0
    let solidCopy: Group | null = null
    let solidMeshes: Mesh[] = []
    let normalIdx = 0
    let solidObj: { outer: Group; inner: Group; mats: MeshPhysicalMaterial[]; height: number; pm: PMREMGenerator; env: Texture } | null = null

    loadLogoModel().then(
      (res) => {
        if (dead) return
        logoModel = res
        const parts: RawMeshPart[] = []
        const transfers: Transferable[] = []
        res.root.updateMatrixWorld(true)
        res.root.traverse((o) => {
          const m = o as Mesh
          if (!m.isMesh) return
          const posAttr = m.geometry.getAttribute('position')
          const posCopy = new Float32Array(posAttr.array as ArrayLike<number>)
          transfers.push(posCopy.buffer as ArrayBuffer)
          const idxAttr = m.geometry.getIndex()
          let idxCopy: Uint16Array | Uint32Array | null = null
          if (idxAttr) {
            idxCopy = idxAttr.array instanceof Uint32Array ? new Uint32Array(idxAttr.array) : new Uint16Array(idxAttr.array as ArrayLike<number>)
            transfers.push(idxCopy.buffer as ArrayBuffer)
          }
          const gold = /brain/i.test(m.name) || /gold/i.test((m.material as { name?: string }).name ?? '')
          parts.push({ pos: posCopy, idx: idxCopy, gold })
        })
        worker.postMessage({ type: 'sampleMesh', parts, k: 9000 } satisfies WorkerIn, transfers)
      },
      () => {},
    )

    // Pointer & tap listener
    const ptr = world.pointer
    let held = false
    const at = (e: PointerEvent) => {
      ptr.x = (e.clientX / vw) * 2 - 1
      ptr.y = -((e.clientY / vh) * 2 - 1)
      ptr.on = true
    }
    const onMove = (e: PointerEvent) => (e.pointerType !== 'touch' || held) && at(e)
    const onDown = (e: PointerEvent) => e.pointerType === 'touch' && ((held = true), at(e))
    const onUp = (e: PointerEvent) => e.pointerType === 'touch' && ((held = false), (ptr.on = false))
    const onLeave = () => (ptr.on = false)
    const stopTaps = watchTaps(
      window,
      (x, y) => {
        if (ring(performance.now(), world)) return
        world.tap = performance.now()
        world.tapAt.x = (x / vw) * 2 - 1
        world.tapAt.y = -((y / vh) * 2 - 1)
      },
      () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    )
    addEventListener('pointermove', onMove, { passive: true })
    addEventListener('pointerdown', onDown, { passive: true })
    addEventListener('pointerup', onUp)
    addEventListener('pointercancel', onUp)
    document.documentElement.addEventListener('pointerleave', onLeave)

    // Resize listener
    let resizeRaf = 0
    const onResize = () => {
      if (resizeRaf) return
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0
        if (dead) return
        vw = innerWidth
        vh = innerHeight
        camera.aspect = vw / Math.max(1, vh)
        camera.updateProjectionMatrix()
        gl.setSize(vw, vh, false)
        layout = { phone: vw < 768, w: vw, h: vh }
        worker.postMessage({ type: 'layout', layout } satisfies WorkerIn)
      })
    }
    addEventListener('resize', onResize, { passive: true })

    // Mutable animation state (zero GC allocations inside tick)
    const K = {
      start: -1,
      age: 0,
      time: 0,
      frames: 0,
      mix: 0,
      flash: 0,
      camZ: CAM_Z,
      lean: 0,
      swayX: 0,
      swayY: 0,
      mswayX: 0,
      mswayY: 0,
      turn: 0,
      dim: 1,
      solid: 0,
      snap: null as string | null,
      pulse: -1,
      lit: false,
      ready: false,
      lastGatherState: '',
      lastGatherVal: '',
      watchStartAt: -1,
      slowFrames: 0,
      fastFrames: 0,
      downgraded: false,
    }
    const par = new Vector2()
    const tgt = new Vector2(9, 9)
    const ptrAt = new Vector2()
    const hit = new Vector3()
    const ray = new Raycaster()
    const plane = new Plane(new Vector3(0, 0, 1), 0)
    const m4 = new Matrix4()
    const euler = new Euler()
    const gatherEl = document.getElementById('gather')

    const put = (slot: 'A' | 'B', key: Key) => {
      let fm = cache.get(key)
      if (!fm) {
        // Fallback immediately with zero-alloc math while worker delivers specialized formation
        if (key === 'arrive') fm = arriveFast(f.n, countOf(key, B), layout)
        else if (key === 'bed') fm = bedFast(f.n, countOf(key, B), layout)
        else if (key === 'horizon') fm = horizonFast(f.n, countOf(key, B), layout)
        else fm = cache.get('cloud') ?? cloudFast(f.n, B.hero, layout)
        if (key !== 'cloud' && key !== 'arrive') requestBuild(key)
      }
      const p = slot === 'A' ? f.slots.aA : f.slots.aB
      const c = slot === 'A' ? f.slots.cA : f.slots.cB
      ;(p.array as Float32Array).set(fm.pos)
      ;(c.array as Float32Array).set(fm.col)
      p.needsUpdate = c.needsUpdate = true
    }

    const startGlyphs = () => {
      if (glyphsStarted) return
      glyphsStarted = true
      const k = Math.floor(B.cuts * 0.62)
      for (const key of ['house', ...DEPTS] as const) {
        worker.postMessage({ type: 'sampleGlyph', key, k } satisfies WorkerIn)
      }
    }

    let rafId = 0
    let lastNow = 0
    let loopMode: Loop = 'always'

    const tick = (now: number) => {
      if (dead || loopMode === 'never') {
        rafId = 0
        return
      }
      const rawDelta = lastNow ? (now - lastNow) / 1000 : 1 / 60
      lastNow = now
      const dt = Math.min(rawDelta, 0.05)

      // Deferred Spotlight poster sampling
      if (world.photoSrc && world.photoSrc !== photoReqSrc && (K.start >= 0 && (K.age - K.start >= GATHER || world.act === 'departments' || world.act === 'spotlight'))) {
        photoReqSrc = world.photoSrc
        loadPhotoPixels(photoReqSrc, Math.floor(B.peak * 0.9)).then(
          ({ cols, rows, rgba }) => {
            if (dead) return
            photoReady = true
            const rect: Rect = world.photo ?? { cx: vw / 2, cy: vh / 2, w: vw * 0.64, h: vw * 0.8 }
            worker.postMessage({ type: 'photoPixels', cols, rows, rgba, rect } satisfies WorkerIn, [rgba.buffer])
            requestBuild('photo')
          },
          () => {},
        )
      }

      const wp = world.photo
      const nextLkey = wp ? `${layout.phone}:${layout.w}:${layout.h}:${wp.cx | 0}:${wp.cy | 0}:${wp.w | 0}:${wp.h | 0}` : `${layout.phone}:${layout.w}:${layout.h}:0:0:0:0`
      if (nextLkey !== layoutKey) {
        layoutKey = nextLkey
        cache.clear()
        f.keys.a = f.keys.b = ''
        cache.set('arrive', arriveFast(f.n, B.hero, layout))
        cache.set('cloud', cloudFast(f.n, B.hero, layout))
        if (meshReady) requestBuild('logo')
        if (photoReady) requestBuild('photo')
      }

      K.age += Math.min(rawDelta, 0.25)
      if (K.start < 0 && (meshReady || K.age > 1.2)) K.start = K.age
      const since = K.start < 0 ? 0 : K.age - K.start
      const gather = Math.min(1, since / GATHER)
      const lit = Math.min(1, Math.max(0, (since - GATHER) / LIGHT))

      if (lit > 0.2 && !K.lit) {
        K.lit = true
        world.lit = true
        cbRef.current.onLit()
      }

      if (gatherEl) {
        const shown = gather >= 1 ? 'done' : 'on'
        if (K.lastGatherState !== shown) {
          K.lastGatherState = shown
          gatherEl.dataset.state = shown
        }
        const gv = gather.toFixed(3)
        if (K.lastGatherVal !== gv) {
          K.lastGatherVal = gv
          gatherEl.style.setProperty('--g', gv)
        }
      }

      // Staged solid logo preparation across frames while particles gather
      if (logoModel && solidStage < 4) {
        if (solidStage === 0) {
          const gold = new MeshPhysicalMaterial({ name: 'gold', color: '#F2B705', metalness: 0.92, roughness: 0.28, clearcoat: 0.4, transparent: true })
          const violet = new MeshPhysicalMaterial({ name: 'violet', color: '#6B12C9', metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2, transparent: true })
          const copy = logoModel.root.clone(true)
          solidMeshes = []
          copy.traverse((o) => {
            const m = o as Mesh
            if (!m.isMesh) return
            m.geometry = m.geometry.clone()
            m.material = /brain/i.test(m.name) ? gold : violet
            solidMeshes.push(m)
          })
          copy.position.y = -logoModel.mid
          solidCopy = copy
          const outer = new Group()
          const inner = new Group()
          outer.add(inner)
          outer.visible = false
          const mkL = <L extends DirectionalLight | PointLight>(l: L, x: number, y: number, z: number) => (l.position.set(x, y, z), l)
          inner.add(
            mkL(new DirectionalLight('#fff4e6', 2.6), -2.8, 3, 3.5),
            mkL(new DirectionalLight('#d9c8ff', 1.1), 3.2, -0.5, 3),
            mkL(new DirectionalLight('#b58cff', 2.2), 0, 2.2, -2.5),
            mkL(new PointLight('#ffd524', 18, 12, 2), 1.8 * 3.6, -1.8 * 3.6, -2.2 * 3.6),
            copy,
          )
          solidObj = { outer, inner, mats: [gold, violet], height: logoModel.height, pm: null as unknown as PMREMGenerator, env: null as unknown as Texture }
          solidStage = 1
        } else if (solidStage === 1) {
          if (normalIdx < solidMeshes.length) {
            solidMeshes[normalIdx++].geometry.computeVertexNormals()
          } else {
            solidStage = 2
          }
        } else if (solidStage === 2 && gather >= 0.4 && solidObj) {
          const pm = new PMREMGenerator(gl)
          const room = new RoomEnvironment()
          const env = pm.fromScene(room, 0.04, 0.1, 100, { size: 128 }).texture
          room.dispose()
          scene.environment = env
          scene.environmentIntensity = 0.55
          solidObj.pm = pm
          solidObj.env = env
          scene.add(solidObj.outer)
          solidStage = 3
        } else if (solidStage === 3 && gather >= 0.6 && solidObj) {
          solidObj.outer.visible = true
          solidObj.mats[0].opacity = 0
          solidObj.mats[1].opacity = 0
          gl.compile(scene, camera)
          solidObj.outer.visible = false
          solidStage = 4
        }
      }

      if (gather >= 1 || world.act === 'departments' || world.act === 'numbers') {
        startGlyphs()
      }

      K.time += dt

      const glyphsAllReady = !!glyphReadyMap.house && DEPTS.every((d) => !!glyphReadyMap[d])
      const fr = score({
        act: world.act,
        progress: world.progress,
        hero: world.hero,
        gather,
        lit,
        ready: { logo: meshReady && cache.has('logo'), glyphs: glyphsAllReady, photo: photoReady && !!world.photo && cache.has('photo') },
      })

      const snapped = fr.a === fr.b
      let changed = false
      if (fr.b !== f.keys.b) {
        put('B', fr.b)
        f.keys.b = fr.b
        changed = true
      }
      if (!snapped && fr.a !== f.keys.a) {
        put('A', fr.a)
        f.keys.a = fr.a
        changed = true
      }
      f.points.geometry.setDrawRange(0, Math.min(f.n, Math.max(countOf(fr.b, B), snapped ? 0 : countOf(fr.a, B))))

      if (gather >= 1) {
        const keys = ['bed', 'cloud', 'tight', 'house', ...DEPTS.map((d) => `dept-${d}`), 'horizon'] as Key[]
        for (let i = 0; i < keys.length; i++) {
          const key = keys[i]
          const ready = key.startsWith('dept') ? !!glyphReadyMap[key.slice(5)] : key !== 'house' || !!glyphReadyMap.house
          if (ready && !cache.has(key) && !pendingBuilds.has(`${layoutKey}:${key}`)) {
            requestBuild(key)
            break
          }
        }
      }

      if (fr.snap && fr.snap !== K.snap) K.flash = 1
      K.snap = fr.snap
      if (world.pulse > 0 && world.pulse !== K.pulse) {
        K.pulse = world.pulse
        K.flash = Math.max(K.flash, 0.7)
      }
      K.flash = Math.max(0, K.flash - dt * 6)
      const m = snapped ? 1 : fr.mix
      K.mix = changed ? m : damp(K.mix, m, 9, dt)
      K.camZ = damp(K.camZ, fr.camZ, 4, dt)
      K.dim = damp(K.dim, fr.dim, 6, dt)
      K.turn = damp(K.turn, fr.turn, 3, dt)
      K.solid = damp(K.solid, fr.solid, 5, dt)
      camera.position.set(0, 0, K.camZ)
      camera.updateMatrixWorld()

      if (ptr.on) {
        tgt.set(ptr.x, ptr.y)
        par.lerp(tgt, 1 - Math.exp(-3.7 * dt))
      } else {
        par.multiplyScalar(Math.pow(0.97, dt * 60))
      }
      K.lean = damp(K.lean, ptr.on ? fr.lean : 0, 3.7, dt)
      K.swayX = damp(K.swayX, ((ptr.on ? -par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03) * fr.sway, 3, dt)
      K.swayY = damp(K.swayY, ((ptr.on ? par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08) * fr.sway, 3, dt)
      K.mswayX = damp(K.mswayX, (ptr.on ? -par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03, 3, dt)
      K.mswayY = damp(K.mswayY, (ptr.on ? par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08, 3, dt)

      const u = f.mat.uniforms
      u.uMix.value = K.mix
      u.uStag.value = fr.stag
      u.uTime.value = K.time
      u.uDrift.value = fr.drift
      u.uPx.value = currentDpr
      u.uScale.value = vh
      u.uLean.value = K.lean
      u.uFlash.value = K.flash
      u.uDim.value = K.dim
      u.uPar.value.copy(par)
      const pl = logoPlacement(layout)
      const pivot = fr.turn ? heroPlacement(layout.phone).position : pl.position
      u.uPivot.value.set(pivot[0], pivot[1], pivot[2])
      euler.set(K.swayX, K.swayY, -K.turn)
      u.uRot.value.setFromMatrix4(m4.makeRotationFromEuler(euler))
      if (ptr.on || par.lengthSq() > 1e-4) {
        ray.setFromCamera(tgt, camera)
        if (ray.ray.intersectPlane(plane, hit)) u.uPtr.value.set(hit.x, hit.y)
      }

      if (solidObj && solidStage >= 3) {
        const on = K.solid > 0.03
        solidObj.outer.visible = on
        if (on) {
          solidObj.outer.position.set(pl.position[0], pl.position[1], pl.position[2])
          solidObj.outer.rotation.set(K.mswayX, K.mswayY, 0)
          solidObj.inner.rotation.set(pl.rotation[0], pl.rotation[1] + Math.sin(K.time * 0.5) * 0.06, pl.rotation[2])
          solidObj.inner.scale.setScalar((pl.height / solidObj.height) * (0.94 + 0.06 * K.solid))
          solidObj.mats[0].opacity = K.solid
          solidObj.mats[1].opacity = K.solid
        }
      }

      const r = ring(now, world)
      u.uWave.value = r ? r.t : -1
      u.uWaveK.value = r ? r.k : 1
      u.uWaveP.value = r ? r.push : 0
      if (r?.from === 'wave') {
        u.uWaveO.value.set(pl.position[0], pl.position[1], 0)
        u.uWaveR.value = halfWidth(layout) * 1.8
      } else if (r?.from === 'tap') {
        ray.setFromCamera(ptrAt.set(world.tapAt.x, world.tapAt.y), camera)
        if (ray.ray.intersectPlane(plane, hit)) u.uWaveO.value.set(hit.x, hit.y, 0)
        u.uWaveR.value = halfWidth(layout) * 1.4
      }

      gl.render(scene, camera)

      if (K.start >= 0 && !K.ready && ++K.frames === 2) {
        K.ready = true
        K.watchStartAt = now + (GATHER + LIGHT + 1.5) * 1000
        cbRef.current.onReady()
      }

      // Lightweight adaptive DPR monitor matching LADDER (never changes particle counts)
      if (!K.downgraded && K.watchStartAt > 0 && now > K.watchStartAt) {
        if (rawDelta > 0.034 && rawDelta < 0.25) {
          K.slowFrames++
          K.fastFrames = 0
          if (K.slowFrames > 24) {
            const next = nextRung(rung, 'down', true)
            if (next !== rung) {
              rung = next
              currentDpr = Math.min(devicePixelRatio, LADDER[rung].dpr)
              gl.setPixelRatio(currentDpr)
              K.downgraded = true
            }
          }
        } else if (rawDelta <= 0.022) {
          K.fastFrames++
          if (K.fastFrames > 30) K.slowFrames = 0
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    const stopWatch = watchLoop(document, (mode) => {
      loopMode = mode
      if (mode === 'always' && !rafId && !dead) {
        lastNow = 0
        rafId = requestAnimationFrame(tick)
      } else if (mode === 'never' && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    })

    if (loopMode === 'always') rafId = requestAnimationFrame(tick)

    return () => {
      dead = true
      stopWatch()
      if (rafId) cancelAnimationFrame(rafId)
      if (resizeRaf) cancelAnimationFrame(resizeRaf)
      removeEventListener('resize', onResize)
      removeEventListener('pointermove', onMove)
      removeEventListener('pointerdown', onDown)
      removeEventListener('pointerup', onUp)
      removeEventListener('pointercancel', onUp)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      stopTaps()
      ptr.on = false
      worker.terminate()
      scene.remove(f.points)
      f.dispose()
      if (solidObj) {
        scene.remove(solidObj.outer)
        solidObj.mats[0].dispose()
        solidObj.mats[1].dispose()
        solidObj.env?.dispose()
        solidObj.pm?.dispose()
        scene.environment = null
      }
      if (solidCopy) {
        solidCopy.traverse((o) => {
          const m = o as Mesh
          if (m.isMesh) m.geometry?.dispose()
        })
      }
      gl.dispose()
    }
  }, [tier])

  return <canvas ref={canvasRef} className="world-canvas" style={{ width: '100%', height: '100%' }} aria-hidden="true" />
}
