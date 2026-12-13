/// <reference lib="webworker" />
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
  NoToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Plane,
  PointLight,
  Points,
  Raycaster,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { heroPlacement, random } from '../cloud'
import {
  CAM_Z,
  GOLD,
  arrive,
  bed,
  cloud,
  glyph,
  halfWidth,
  horizon,
  logo,
  logoPlacement,
  photo,
  rgb,
  type Formation,
  type GlyphSample,
  type Layout,
  type MeshSample,
  type PhotoSample,
} from '../formations'
import { loadLogoModel } from '../model'
import { ring } from '../ripple'
import { sampleMesh, spread } from '../sample'
import { GLYPH_SIZE, glyphSvg } from './glyphSvg'
import { DEPTS, score, type Key } from '../score'
import { BUDGET, LADDER, nextRung, type Budget } from '../tier'
import { DEPARTMENTS } from '../../content/departments'
import type { FromWorker, State, ToWorker } from './protocol'

// The mobile world engine: the same field, solid logo, score and performance ladder as the desktop's React Three Fiber
// World (src/world/World.tsx, the reference implementation), rendered from a worker into an OffscreenCanvas so that
// neither three.js nor the GPU's frame back-pressure ever blocks the page's main thread on a phone. The frame logic is a
// line-for-line port of World.tsx's Field and useSolid, with R3F's renderer defaults (`flat`, sRGB output, the default
// camera looking at the origin) and drei's PerformanceMonitor reproduced; keep the two in step when either changes.

const scope = self as unknown as DedicatedWorkerGlobalScope
const post = (m: FromWorker) => scope.postMessage(m)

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
    // in flight between two formations a point arcs a little off the straight line, so the blend reads as a swarm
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
  g.setAttribute('aR', new BufferAttribute(new Float32Array(n * 4).map(() => rnd()), 4))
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

type Samples = { mesh: MeshSample | null; glyphs: Partial<Record<string, GlyphSample>>; photo: PhotoSample | null; photoSrc: string }
type Solid = { outer: Group; inner: Group; mats: MeshPhysicalMaterial[]; height: number; mid: number }

const countOf = (k: Key, b: Budget) => (k === 'photo' ? b.peak : k.startsWith('dept') || k === 'house' || k === 'horizon' ? b.cuts : b.hero)

/** R3F's clock semantics: getDelta() from the previous call, restarted when the frameloop resumes. */
const clock = {
  old: -1,
  start() {
    this.old = performance.now()
  },
  stop() {
    this.old = -1
  },
  getDelta() {
    const now = performance.now()
    if (this.old < 0) {
      this.old = now
      return 0
    }
    const d = (now - this.old) / 1000
    this.old = now
    return d
  },
}

// ---------- the engine state ----------

let gl: WebGLRenderer
let canvas: OffscreenCanvas
const scene = new Scene()
const camera = new PerspectiveCamera(75, 0, 0.1, 1000)
const size = { width: 0, height: 0 }
let deviceDpr = 1
let dpr = 1
let rung = 2
let fell = false
let B: Budget = BUDGET[1]
let timeShift = 0 // main-thread time + timeShift = worker time
let S: State
let running = true
let rafHandle = 0
let dead = false

let field: ReturnType<typeof makeField> | null = null
const samples: Samples = { mesh: null, glyphs: {}, photo: null, photoSrc: '' }
const cache = new Map<string, Formation>()
let solid: Solid | null = null
let glyphGen = 0

const K = { start: -1, age: 0, time: 0, frames: 0, mix: 0, flash: 0, camZ: CAM_Z, lean: 0, sway: new Vector2(), msway: new Vector2(), turn: 0, dim: 1, solid: 0, snap: null as string | null, ground: '', pulse: -1, layout: '', lit: false }
const T = { par: new Vector2(), tgt: new Vector2(9, 9), at: new Vector2(), hit: new Vector3(), ray: new Raycaster(), plane: new Plane(new Vector3(0, 0, 1), 0), m4: new Matrix4(), e: new Euler(), color: new Color(), gather: '' }

// drei's PerformanceMonitor with World.tsx's settings: 10 averages of 250 ms, 75 % threshold, refresh-rate bounds
const monitor = { on: false, refreshrate: 0, index: 0, frames: [] as number[], averages: [] as number[] }
function monitorFrame() {
  if (!monitor.on) return
  const m = monitor
  if (m.averages.length >= 10) return
  m.frames.push(performance.now())
  const passed = m.frames[m.frames.length - 1] - m.frames[0]
  if (passed < 250) return
  const fps = Math.round((m.frames.length / passed) * 1000)
  m.refreshrate = Math.max(m.refreshrate, fps)
  m.averages[m.index++ % 10] = fps
  if (m.averages.length === 10) {
    const [lower, upper] = m.refreshrate > 100 ? [60, 100] : [40, 60]
    if (m.averages.filter((v) => v >= upper).length > 7.5) setRung(nextRung(rung, 'up', fell))
    if (m.averages.filter((v) => v < lower).length > 7.5) {
      fell = true
      setRung(nextRung(rung, 'down', true))
    }
    m.averages = []
  }
  m.frames = []
}

function applySize() {
  camera.aspect = size.width / size.height
  camera.updateProjectionMatrix()
  gl.setPixelRatio(dpr)
  gl.setSize(size.width, size.height, false)
}

function setRung(next: number) {
  if (next === rung) return
  rung = next
  const step = LADDER[rung]
  const nextDpr = Math.min(deviceDpr, step.dpr)
  if (nextDpr !== dpr) {
    dpr = nextDpr
    applySize()
  }
  setBudget(step.budget)
}

// ---------- the field and its samples (World.tsx Field's effects) ----------

function setBudget(next: 1 | 2) {
  const prev = field ? B : null
  B = BUDGET[next]
  if (!prev || prev.peak !== B.peak) {
    if (field) {
      scene.remove(field.points)
      field.dispose()
    }
    field = makeField(B.peak)
    scene.add(field.points)
    cache.clear()
    // a budget change resamples the poster at the new peak's grid
    samples.photo = null
    samples.photoSrc = ''
  }
  if (prev && prev.cuts === B.cuts) return
  // the formations drawn from files: the model and the house and six department glyphs (rasterised on the main thread)
  const gen = ++glyphGen
  loadLogoModel().then(
    ({ root }) => {
      if (gen !== glyphGen) return
      samples.mesh = sampleMesh(root, 9000)
      cache.clear()
    },
    () => {},
  )
  for (const key of ['house', ...DEPTS] as const) post({ type: 'glyph', key, k: Math.floor(B.cuts * 0.62), gen, svg: glyphSvg(key), size: GLYPH_SIZE })
}

/** World.tsx useSolid: the solid logo, its two materials and the Blender file's four lights. */
function buildSolid() {
  const pm = new PMREMGenerator(gl)
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.55
  const gold = new MeshPhysicalMaterial({ name: 'gold', color: '#F2B705', metalness: 0.92, roughness: 0.28, clearcoat: 0.4, transparent: true })
  const violet = new MeshPhysicalMaterial({ name: 'violet', color: '#6B12C9', metalness: 0.35, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.2, transparent: true })
  const outer = new Group()
  const inner = new Group()
  outer.add(inner)
  outer.visible = false
  const light = <L extends DirectionalLight | PointLight>(l: L, x: number, y: number, z: number) => (l.position.set(x, y, z), l)
  inner.add(
    light(new DirectionalLight('#fff4e6', 2.6), -2.8, 3, 3.5),
    light(new DirectionalLight('#d9c8ff', 1.1), 3.2, -0.5, 3),
    light(new DirectionalLight('#b58cff', 2.2), 0, 2.2, -2.5),
    light(new PointLight('#ffd524', 18, 12, 2), 1.8 * 3.6, -1.8 * 3.6, -2.2 * 3.6),
  )
  scene.add(outer)
  return loadLogoModel().then(
    ({ root, height, mid }) => {
      const copy = root.clone(true)
      copy.traverse((o) => {
        const m = o as Mesh
        if (!m.isMesh) return
        m.geometry = m.geometry.clone()
        m.geometry.computeVertexNormals()
        m.material = /brain/i.test(m.name) ? gold : violet
      })
      copy.position.y = -mid
      inner.add(copy)
      solid = { outer, inner, mats: [gold, violet], height, mid }
      // Compile and link the logo's physical materials now, with its lights in the scene, instead of on the frame it
      // first appears mid-intro: one draw at zero opacity. Nothing can show: the gather has not started (it waits for
      // the model's sample, the next callback on this promise), every point is still empty and the canvas is unfaded.
      outer.visible = true
      gold.opacity = violet.opacity = 0
      gl.render(scene, camera)
      outer.visible = false
    },
    () => {},
  )
}

// ---------- the frame (World.tsx Field's useFrame) ----------

function get(key: Key, l: Layout): Formation {
  const f = field!
  const s = samples
  let fm = cache.get(key)
  if (fm) return fm
  const c = countOf(key, B)
  if (key === 'arrive') fm = arrive(f.n, c, l)
  else if (key === 'logo' && s.mesh) fm = logo(f.n, c, l, s.mesh)
  else if (key === 'bed') fm = bed(f.n, c, l)
  else if (key === 'tight') fm = cloud(f.n, c, l, 0.55)
  else if (key === 'horizon') fm = horizon(f.n, c, l)
  else if (key === 'photo' && s.photo && S.photo) fm = photo(f.n, c, l, s.photo, S.photo)
  else if (key === 'house' && s.glyphs.house) fm = glyph(f.n, c, l, s.glyphs.house, GOLD, true)
  else if (key.startsWith('dept-') && s.glyphs[key.slice(5)]) {
    const d = DEPARTMENTS.find((x) => x.glyph === key.slice(5))
    fm = glyph(f.n, c, l, s.glyphs[key.slice(5)]!, rgb(d?.accent ?? '#FFD524'))
  } else fm = cloud(f.n, c, l)
  cache.set(key, fm)
  return fm
}

const WARM = ['bed', 'cloud', 'tight', 'house', ...DEPTS.map((d) => `dept-${d}`), 'horizon'] as Key[]

function frame(delta: number) {
  const f = field
  if (!f) return
  const s = samples
  const dt = Math.min(delta, 0.05)
  const l: Layout = { phone: size.width < 768, w: size.width, h: size.height }

  if (S.photoSrc && S.photoSrc !== s.photoSrc) {
    s.photoSrc = S.photoSrc
    post({ type: 'photo', src: S.photoSrc, points: Math.floor(B.peak * 0.9) })
  }

  const lkey = `${l.phone}:${l.w}:${l.h}:${JSON.stringify(S.photo)}`
  if (lkey !== K.layout) {
    K.layout = lkey
    cache.clear()
    f.keys.a = f.keys.b = ''
  }

  K.age += Math.min(delta, 0.25)
  if (K.start < 0 && (s.mesh || K.age > 1.2)) K.start = K.age
  const since = K.start < 0 ? 0 : K.age - K.start
  const gather = Math.min(1, since / GATHER)
  const lit = Math.min(1, Math.max(0, (since - GATHER) / LIGHT))
  if (lit > 0.2 && !K.lit) {
    K.lit = true
    post({ type: 'lit' })
  }
  const g = gather.toFixed(3)
  if (g !== T.gather) {
    T.gather = g
    post({ type: 'gather', g, state: gather >= 1 ? 'done' : 'on' })
  }
  K.time += dt

  const fr = score({
    act: S.act,
    progress: S.progress,
    hero: S.hero,
    gather,
    lit,
    ready: { logo: !!s.mesh, glyphs: DEPTS.every((d) => s.glyphs[d]) && !!s.glyphs.house, photo: !!s.photo && !!S.photo },
  })

  const put = (slot: 'A' | 'B', key: Key) => {
    const fm = get(key, l)
    const p = slot === 'A' ? f.slots.aA : f.slots.aB
    const c = slot === 'A' ? f.slots.cA : f.slots.cB
    ;(p.array as Float32Array).set(fm.pos)
    ;(c.array as Float32Array).set(fm.col)
    p.needsUpdate = c.needsUpdate = true
  }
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
    const ahead = WARM.find((key) => !cache.has(key) && (key.startsWith('dept') ? !!s.glyphs[key.slice(5)] : key !== 'house' || !!s.glyphs.house))
    if (ahead) get(ahead, l)
  }

  if (fr.snap && fr.snap !== K.snap) K.flash = 1
  K.snap = fr.snap
  if (S.pulse > 0 && S.pulse !== K.pulse) {
    K.pulse = S.pulse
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

  const p = S.pointer
  if (p.on) {
    T.tgt.set(p.x, p.y)
    T.par.lerp(T.tgt, 1 - Math.exp(-3.7 * dt))
  } else T.par.multiplyScalar(Math.pow(0.97, dt * 60))
  K.lean = damp(K.lean, p.on ? fr.lean : 0, 3.7, dt)
  K.sway.x = damp(K.sway.x, ((p.on ? -T.par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03) * fr.sway, 3, dt)
  K.sway.y = damp(K.sway.y, ((p.on ? T.par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08) * fr.sway, 3, dt)
  K.msway.x = damp(K.msway.x, (p.on ? -T.par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03, 3, dt)
  K.msway.y = damp(K.msway.y, (p.on ? T.par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08, 3, dt)

  const u = f.mat.uniforms
  u.uMix.value = K.mix
  u.uStag.value = fr.stag
  u.uTime.value = K.time
  u.uDrift.value = fr.drift
  u.uPx.value = dpr
  u.uScale.value = size.height
  u.uLean.value = K.lean
  u.uFlash.value = K.flash
  u.uDim.value = K.dim
  u.uPar.value.copy(T.par)
  const pl = logoPlacement(l)
  const pivot = fr.turn ? heroPlacement(l.phone).position : pl.position
  u.uPivot.value.set(pivot[0], pivot[1], pivot[2])
  T.e.set(K.sway.x, K.sway.y, -K.turn)
  u.uRot.value.setFromMatrix4(T.m4.makeRotationFromEuler(T.e))
  if (p.on || T.par.lengthSq() > 1e-4) {
    T.ray.setFromCamera(T.tgt, camera)
    if (T.ray.ray.intersectPlane(T.plane, T.hit)) u.uPtr.value.set(T.hit.x, T.hit.y)
  }

  const ground = fr.ground ? `${fr.ground.color}:${fr.ground.alpha}` : ''
  if (ground !== K.ground) {
    K.ground = ground
    gl.setClearColor(T.color.set(fr.ground?.color ?? '#0b0812'), fr.ground?.alpha ?? 0)
  }

  const so = solid
  if (so) {
    const on = K.solid > 0.03
    so.outer.visible = on
    if (on) {
      so.outer.position.set(pl.position[0], pl.position[1], pl.position[2])
      so.outer.rotation.set(K.msway.x, K.msway.y, 0)
      so.inner.rotation.set(pl.rotation[0], pl.rotation[1] + Math.sin(K.time * 0.5) * 0.06, pl.rotation[2])
      so.inner.scale.setScalar((pl.height / so.height) * (0.94 + 0.06 * K.solid))
      for (const mt of so.mats) mt.opacity = K.solid
    }
  }

  const r = ring(performance.now(), S)
  u.uWave.value = r ? r.t : -1
  u.uWaveK.value = r ? r.k : 1
  u.uWaveP.value = r ? r.push : 0
  if (r?.from === 'wave') {
    u.uWaveO.value.set(pl.position[0], pl.position[1], 0)
    u.uWaveR.value = halfWidth(l) * 1.8
  } else if (r?.from === 'tap') {
    T.ray.setFromCamera(T.at.set(S.tapAt.x, S.tapAt.y), camera)
    if (T.ray.ray.intersectPlane(T.plane, T.hit)) u.uWaveO.value.set(T.hit.x, T.hit.y, 0)
    u.uWaveR.value = halfWidth(l) * 1.4
  }

  if (K.start >= 0 && ++K.frames === 2) {
    post({ type: 'ready' })
    setTimeout(() => (monitor.on = true), (GATHER + LIGHT + 1.5) * 1000)
  }
}

// ---------- the loop: stopped while nothing it draws would be seen (World.tsx watchLoop) ----------

const raf: (cb: () => void) => number =
  typeof scope.requestAnimationFrame === 'function' ? (cb) => scope.requestAnimationFrame(cb) : (cb) => setTimeout(cb, 1000 / 60) as unknown as number

function tick() {
  rafHandle = 0
  if (!running || dead) return
  try {
    const delta = clock.getDelta()
    monitorFrame()
    frame(delta)
    gl.render(scene, camera)
  } catch (e) {
    dead = true
    post({ type: 'error', message: String(e) })
    return
  }
  rafHandle = raf(tick)
}

function setRunning(next: boolean) {
  if (next === running) return
  running = next
  if (running) {
    clock.start()
    if (!rafHandle) rafHandle = raf(tick)
  } else clock.stop()
}

const toLocal = (t: number) => (t > 0 ? t + timeShift : t)
function setState(next: State) {
  S = { ...next, tap: toLocal(next.tap), wave: toLocal(next.wave), pulse: toLocal(next.pulse) }
  setRunning(!(S.covered || S.frozen || S.hidden))
}

scope.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data
  if (m.type === 'init') {
    canvas = m.canvas
    timeShift = m.origin - performance.timeOrigin
    setState(m.state)
    try {
      gl = new WebGLRenderer({ powerPreference: 'high-performance', canvas, antialias: true, alpha: true, stencil: false })
    } catch {
      post({ type: 'unsupported' })
      return
    }
    gl.outputColorSpace = SRGBColorSpace
    gl.toneMapping = NoToneMapping
    gl.setClearColor(0x000000, 0)
    canvas.addEventListener('webglcontextlost', () => post({ type: 'lost' }), { once: true })
    camera.fov = 45
    camera.near = 0.1
    camera.far = 140
    camera.position.set(0, 0, CAM_Z)
    camera.lookAt(0, 0, 0)
    size.width = m.w
    size.height = m.h
    deviceDpr = m.deviceDpr
    rung = m.rung
    dpr = Math.min(deviceDpr, LADDER[rung].dpr)
    applySize()
    // as in World.tsx everything starts at once; the solid's model callback is registered first, so its materials are
    // compiled before the field's mesh sample (same promise, next callback) lets the gather begin
    void buildSolid()
    setBudget(LADDER[rung].budget)
    if (running && !rafHandle) rafHandle = raf(tick)
  } else if (m.type === 'resize') {
    size.width = m.w
    size.height = m.h
    deviceDpr = m.deviceDpr
    if (gl) applySize()
  } else if (m.type === 'state') setState(m.state)
  else if (m.type === 'glyph') {
    if (m.gen !== glyphGen) return
    // sample.ts sampleGlyph's second half, on the pixels the main thread drew
    const S = GLYPH_SIZE
    let pts: GlyphSample['pts']
    try {
      pts = spread({ w: S, h: S, data: m.pixels }, m.k).map((i) => ({ x: ((i % S) + 0.5) / S - 0.5, y: 0.5 - (Math.floor(i / S) + 0.5) / S }))
    } catch {
      return
    }
    samples.glyphs[m.key] = { pts }
    cache.delete(m.key === 'house' ? 'house' : `dept-${m.key}`)
  } else if (m.type === 'photo') {
    samples.photo = m.sample
    cache.delete('photo')
  }
}
