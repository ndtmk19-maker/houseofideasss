import { PerformanceMonitor } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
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
  Plane,
  PointLight,
  Points,
  Raycaster,
  ShaderMaterial,
  Vector2,
  Vector3,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { heroPlacement, random } from './cloud'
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
} from './formations'
import { loadLogoModel } from './model'
import { sampleGlyph, sampleMesh, samplePhoto } from './sample'
import { DEPTS, score, type Key } from './score'
import { watchLoop } from './loop'
import { ring, watchTaps } from './ripple'
import { world } from './store'
import { BUDGET, LADDER, nextRung, startRung, type Budget, type Tier } from './tier'
import { DEPARTMENTS } from '../content/departments'
import { isReduced } from '../lib/motion'

// The world layer: one canvas fixed behind the whole page, one WebGL context, one field of points that holds a
// formation per act, driven by the score, plus the solid 3D logo. Adapted from VIC ENP `src/world/World.tsx` (the
// field geometry, the shader, the frame loop, the pointer and the performance ladder).

export type WorldProps = { tier: Exclude<Tier, 0>; onReady: () => void; onLit: () => void; onLost: () => void }

const GATHER = 2.6 // s, points stream in from the edges and gather into the logo
const LIGHT = 0.9 // s, then the solid logo materialises inside them
const damp = (from: number, to: number, k: number, dt: number) => from + (to - from) * (1 - Math.exp(-k * dt))

// VIC's field shader: two formations blended per point with a stagger, drift, rotation about a pivot, depth parallax,
// the lean toward the pointer, a ring that brightens and nudges the points it passes, a white flash on a hard cut.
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

const countOf = (k: Key, b: Budget) => (k === 'photo' ? b.peak : k.startsWith('dept') || k === 'house' || k === 'horizon' ? b.cuts : b.hero)

/** The solid logo, its two materials and the Blender file's four lights (Key, Fill, Rim Back, Rim Gold), Y-up. */
function useSolid() {
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  const ref = useRef<{ outer: Group; inner: Group; mats: MeshPhysicalMaterial[]; height: number; mid: number } | null>(null)
  useEffect(() => {
    let gone = false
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
    const lights = [
      light(new DirectionalLight('#fff4e6', 2.6), -2.8, 3, 3.5),
      light(new DirectionalLight('#d9c8ff', 1.1), 3.2, -0.5, 3),
      light(new DirectionalLight('#b58cff', 2.2), 0, 2.2, -2.5),
      light(new PointLight('#ffd524', 18, 12, 2), 1.8 * 3.6, -1.8 * 3.6, -2.2 * 3.6),
    ]
    inner.add(...lights)
    loadLogoModel().then(
      ({ root, height, mid }) => {
        if (gone) return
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
        ref.current = { outer, inner, mats: [gold, violet], height, mid }
      },
      () => {},
    )
    scene.add(outer)
    return () => {
      gone = true
      scene.remove(outer)
      gold.dispose()
      violet.dispose()
      env.dispose()
      pm.dispose()
      scene.environment = null
      ref.current = null
    }
  }, [scene, gl])
  return ref
}

function Field({ budget, onReady, onLit }: { budget: 1 | 2; onReady: () => void; onLit: () => void }) {
  const scene = useThree((s) => s.scene)
  const setFrameloop = useThree((s) => s.setFrameloop)
  const B = BUDGET[budget]
  const field = useRef<ReturnType<typeof makeField> | null>(null)
  const samples = useRef<Samples>({ mesh: null, glyphs: {}, photo: null, photoSrc: '' })
  const cache = useRef(new Map<string, Formation>())
  const solid = useSolid()

  useEffect(() => {
    const f = makeField(B.peak)
    field.current = f
    scene.add(f.points)
    cache.current.clear()
    // a budget change resamples the poster at the new peak's grid (VIC #43)
    samples.current.photo = null
    samples.current.photoSrc = ''
    return () => {
      scene.remove(f.points)
      f.dispose()
      field.current = null
    }
  }, [scene, B.peak])

  // the formations drawn from files: the model, the house and the six department glyphs
  useEffect(() => {
    let gone = false
    loadLogoModel().then(
      ({ root }) => !gone && ((samples.current.mesh = sampleMesh(root, 9000)), cache.current.clear()),
      () => {},
    )
    for (const key of ['house', ...DEPTS] as const)
      sampleGlyph(key, Math.floor(B.cuts * 0.62)).then(
        (s) => {
          if (gone) return
          samples.current.glyphs[key] = s
          cache.current.delete(key === 'house' ? 'house' : `dept-${key}`)
        },
        () => {},
      )
    return () => {
      gone = true
    }
  }, [B.cuts])

  useEffect(() => watchLoop(document, setFrameloop), [setFrameloop])

  const k = useRef({ start: -1, age: 0, time: 0, frames: 0, mix: 0, flash: 0, camZ: CAM_Z, lean: 0, sway: new Vector2(), msway: new Vector2(), turn: 0, dim: 1, solid: 0, snap: null as string | null, ground: '', pulse: -1, layout: '', lit: false })
  const tmp = useRef({
    par: new Vector2(),
    tgt: new Vector2(9, 9),
    at: new Vector2(),
    hit: new Vector3(),
    ray: new Raycaster(),
    plane: new Plane(new Vector3(0, 0, 1), 0),
    m4: new Matrix4(),
    e: new Euler(),
    color: new Color(),
    gatherEl: document.getElementById('gather'),
  })

  useFrame((state, delta) => {
    const f = field.current
    if (!f) return
    const K = k.current
    const T = tmp.current
    const s = samples.current
    const dt = Math.min(delta, 0.05)
    const { camera, size, viewport, gl } = state
    const l: Layout = { phone: size.width < 768, w: size.width, h: size.height }

    // the Spotlight poster: sampled once its source is known, at the peak's count
    if (world.photoSrc && world.photoSrc !== s.photoSrc) {
      s.photoSrc = world.photoSrc
      samplePhoto(world.photoSrc, Math.floor(B.peak * 0.9)).then(
        (p) => ((s.photo = p), cache.current.delete('photo')),
        () => {},
      )
    }

    const lkey = `${l.phone}:${l.w}:${l.h}:${JSON.stringify(world.photo)}`
    if (lkey !== K.layout) {
      K.layout = lkey
      cache.current.clear()
      f.keys.a = f.keys.b = ''
    }

    // arrival: once the model's sample is in (or failed past a second), the points stream in and gather
    K.age += Math.min(delta, 0.25)
    if (K.start < 0 && (s.mesh || K.age > 1.2)) K.start = K.age
    const since = K.start < 0 ? 0 : K.age - K.start
    const gather = Math.min(1, since / GATHER)
    const lit = Math.min(1, Math.max(0, (since - GATHER) / LIGHT))
    if (lit > 0.2 && !K.lit) {
      K.lit = true
      world.lit = true
      onLit()
    }
    if (T.gatherEl) {
      const shown = gather >= 1 ? 'done' : 'on'
      if (T.gatherEl.dataset.state !== shown) T.gatherEl.dataset.state = shown
      T.gatherEl.style.setProperty('--g', gather.toFixed(3))
    }
    K.time += dt

    const fr = score({
      act: world.act,
      progress: world.progress,
      hero: world.hero,
      gather,
      lit,
      ready: { logo: !!s.mesh, glyphs: DEPTS.every((d) => s.glyphs[d]) && !!s.glyphs.house, photo: !!s.photo && !!world.photo },
    })

    const get = (key: Key): Formation => {
      let fm = cache.current.get(key)
      if (fm) return fm
      const c = countOf(key, B)
      if (key === 'arrive') fm = arrive(f.n, c, l)
      else if (key === 'logo' && s.mesh) fm = logo(f.n, c, l, s.mesh)
      else if (key === 'bed') fm = bed(f.n, c, l)
      else if (key === 'tight') fm = cloud(f.n, c, l, 0.55)
      else if (key === 'horizon') fm = horizon(f.n, c, l)
      else if (key === 'photo' && s.photo && world.photo) fm = photo(f.n, c, l, s.photo, world.photo)
      else if (key === 'house' && s.glyphs.house) fm = glyph(f.n, c, l, s.glyphs.house, GOLD, true)
      else if (key.startsWith('dept-') && s.glyphs[key.slice(5)]) {
        const d = DEPARTMENTS.find((x) => x.glyph === key.slice(5))
        fm = glyph(f.n, c, l, s.glyphs[key.slice(5)]!, rgb(d?.accent ?? '#FFD524'))
      } else fm = cloud(f.n, c, l)
      cache.current.set(key, fm)
      return fm
    }
    const put = (slot: 'A' | 'B', key: Key) => {
      const fm = get(key)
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
    // warm one formation per frame once the logo has gathered, so a cut entered for the first time never stalls
    if (gather >= 1) {
      const ahead = (['bed', 'cloud', 'tight', 'house', ...DEPTS.map((d) => `dept-${d}`), 'horizon'] as Key[]).find(
        (key) => !cache.current.has(key) && (key.startsWith('dept') ? !!s.glyphs[key.slice(5)] : key !== 'house' || !!s.glyphs.house),
      )
      if (ahead) get(ahead)
    }

    // hard cuts land at once with a white flash that decays in about 0.17 s; blends ease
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

    // the pointer: the field leans toward it and swings by depth; a formation turns toward it
    const p = world.pointer
    if (p.on) {
      T.tgt.set(p.x, p.y)
      T.par.lerp(T.tgt, 1 - Math.exp(-3.7 * dt))
    } else T.par.multiplyScalar(Math.pow(0.97, dt * 60))
    K.lean = damp(K.lean, p.on ? fr.lean : 0, 3.7, dt)
    K.sway.x = damp(K.sway.x, ((p.on ? -T.par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03) * fr.sway, 3, dt)
    K.sway.y = damp(K.sway.y, ((p.on ? T.par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08) * fr.sway, 3, dt)

    // the solid logo always turns toward the pointer, whatever the points do
    K.msway.x = damp(K.msway.x, (p.on ? -T.par.y * 0.16 : 0) + Math.sin(K.time / 4) * 0.03, 3, dt)
    K.msway.y = damp(K.msway.y, (p.on ? T.par.x * 0.32 : 0) + Math.sin(K.time / 5) * 0.08, 3, dt)

    const u = f.mat.uniforms
    u.uMix.value = K.mix
    u.uStag.value = fr.stag
    u.uTime.value = K.time
    u.uDrift.value = fr.drift
    u.uPx.value = viewport.dpr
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

    // the ground steps between night and a lift of it on every second cut, hard, no fade
    const ground = fr.ground ? `${fr.ground.color}:${fr.ground.alpha}` : ''
    if (ground !== K.ground) {
      K.ground = ground
      gl.setClearColor(T.color.set(fr.ground?.color ?? '#0b0812'), fr.ground?.alpha ?? 0)
    }

    // the solid logo: on the same placement and turn as the points that sample it, so the two dissolve into each other
    const so = solid.current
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

    // the ring of light: a confirmed subscription or registration, then a tap on a phone
    const r = ring(performance.now(), world)
    u.uWave.value = r ? r.t : -1
    u.uWaveK.value = r ? r.k : 1
    u.uWaveP.value = r ? r.push : 0
    if (r?.from === 'wave') {
      u.uWaveO.value.set(pl.position[0], pl.position[1], 0)
      u.uWaveR.value = halfWidth(l) * 1.8
    } else if (r?.from === 'tap') {
      T.ray.setFromCamera(T.at.set(world.tapAt.x, world.tapAt.y), camera)
      if (T.ray.ray.intersectPlane(T.plane, T.hit)) u.uWaveO.value.set(T.hit.x, T.hit.y, 0)
      u.uWaveR.value = halfWidth(l) * 1.4
    }

    if (K.start >= 0 && ++K.frames === 2) onReady()
  })

  return null
}

/** The pointer into the store: a mouse anywhere over the page, a finger only while it is held down, and taps. */
function usePointer() {
  useEffect(() => {
    const p = world.pointer
    let held = false
    let vw = innerWidth
    let vh = innerHeight
    const size = () => ((vw = innerWidth), (vh = innerHeight))
    const at = (e: PointerEvent) => {
      p.x = (e.clientX / vw) * 2 - 1
      p.y = -((e.clientY / vh) * 2 - 1)
      p.on = true
    }
    const move = (e: PointerEvent) => (e.pointerType !== 'touch' || held) && at(e)
    const down = (e: PointerEvent) => e.pointerType === 'touch' && ((held = true), at(e))
    const up = (e: PointerEvent) => e.pointerType === 'touch' && ((held = false), (p.on = false))
    const leave = () => (p.on = false)
    const taps = watchTaps(
      window,
      (x, y) => {
        if (ring(performance.now(), world)) return
        world.tap = performance.now()
        world.tapAt.x = (x / innerWidth) * 2 - 1
        world.tapAt.y = -((y / innerHeight) * 2 - 1)
      },
      () => isReduced(),
    )
    addEventListener('resize', size)
    addEventListener('pointermove', move, { passive: true })
    addEventListener('pointerdown', down, { passive: true })
    addEventListener('pointerup', up)
    addEventListener('pointercancel', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      removeEventListener('resize', size)
      removeEventListener('pointermove', move)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
      removeEventListener('pointercancel', up)
      document.documentElement.removeEventListener('pointerleave', leave)
      taps()
      p.on = false
    }
  }, [])
}

export default function World({ tier, onReady, onLit, onLost }: WorldProps) {
  const [rung, setRung] = useState(startRung(tier))
  const { budget, dpr } = LADDER[rung]
  const [watch, setWatch] = useState(false)
  const fell = useRef(false)
  usePointer()
  return (
    <Canvas
      className="world-canvas"
      aria-hidden="true"
      flat
      dpr={Math.min(devicePixelRatio, dpr)}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false }}
      camera={{ fov: 45, near: 0.1, far: 140, position: [0, 0, CAM_Z] }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0)
        gl.domElement.addEventListener('webglcontextlost', onLost, { once: true })
      }}
    >
      {watch && (
        <PerformanceMonitor
          onDecline={() => {
            fell.current = true
            setRung((r) => nextRung(r, 'down', true))
          }}
          onIncline={() => setRung((r) => nextRung(r, 'up', fell.current))}
        />
      )}
      <Field
        budget={budget}
        onLit={onLit}
        onReady={() => {
          onReady()
          setTimeout(() => setWatch(true), (GATHER + LIGHT + 1.5) * 1000)
        }}
      />
    </Canvas>
  )
}
