import { heroPlacement, random } from './cloud'
import {
  AMBER,
  BRIGHT,
  GOLD,
  HH,
  LILAC,
  VIOLET,
  glyphPlacement,
  halfWidth,
  logoPlacement,
  rgb,
  type Formation,
  type GlyphSample,
  type Layout,
  type MeshSample,
  type PhotoSample,
  type Placement,
  type Rect,
  type Rgb,
} from './formations'

// Zero-allocation typed-array formation builders for the mobile engine & Web Worker.
// Produces bit-for-bit identical particle positions, colours, sizes, and RNG sequences as `formations.ts`,
// eliminating ~66,000 temporary JS array/object allocations per formation.

function constellationFlat(n: number, seed = 7): Float32Array {
  const rnd = random(seed)
  const out = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    const r = Math.pow(rnd(), 1.15) * 7.5
    const a = (i % 3) * 2.094 + r * 0.55 + (rnd() - 0.5) * 0.9
    const o = i * 3
    out[o] = Math.cos(a) * r * 1.15
    out[o + 1] = Math.sin(a) * r * 0.62 + (rnd() - 0.5) * 0.5
    out[o + 2] = (rnd() - 0.5) * 11 * (1 - r / 10)
  }
  return out
}

function fillTwins(pos: Float32Array, col: Float32Array, k: number, n: number) {
  for (let i = k; i < n; i++) {
    const t = (i % k) * 4
    const o = i * 4
    pos[o] = pos[t]
    pos[o + 1] = pos[t + 1]
    pos[o + 2] = pos[t + 2]
    pos[o + 3] = pos[t + 3]
    col[o] = col[t]
    col[o + 1] = col[t + 1]
    col[o + 2] = col[t + 2]
    col[o + 3] = 0
  }
}

type Trig = {
  scale: number
  cz: number
  sz: number
  cy: number
  sy: number
  cx: number
  sx: number
  px: number
  py: number
  pz: number
}

function trigOf(pl: Placement): Trig {
  const [rx, ry, rz] = pl.rotation
  const [px, py, pz] = pl.position
  return {
    scale: pl.scale,
    cz: Math.cos(rz),
    sz: Math.sin(rz),
    cy: Math.cos(ry),
    sy: Math.sin(ry),
    cx: Math.cos(rx),
    sx: Math.sin(rx),
    px,
    py,
    pz,
  }
}

function writePlaced(pos: Float32Array, o: number, x: number, y: number, z: number, s: number, t: Trig) {
  x *= t.scale
  y *= t.scale
  z *= t.scale
  let nx = x * t.cz - y * t.sz
  let ny = x * t.sz + y * t.cz
  x = nx
  y = ny
  nx = x * t.cy + z * t.sy
  let nz = -x * t.sy + z * t.cy
  x = nx
  z = nz
  ny = y * t.cx - z * t.sx
  nz = y * t.sx + z * t.cx
  pos[o] = x + t.px
  pos[o + 1] = ny + t.py
  pos[o + 2] = nz + t.pz
  pos[o + 3] = s
}

function writeCloudPoint(pos: Float32Array, col: Float32Array, o: number, bz: number, i: number, r: number) {
  const nr = Math.min(1, Math.max(0, (bz + 6) / 12))
  const bright = i < BRIGHT
  if (bright) {
    const t = Math.pow(nr, 1.4)
    col[o] = LILAC[0] + (GOLD[0] - LILAC[0]) * t
    col[o + 1] = LILAC[1] + (GOLD[1] - LILAC[1]) * t
    col[o + 2] = LILAC[2] + (GOLD[2] - LILAC[2]) * t
  } else {
    col[o] = VIOLET[0] + (LILAC[0] - VIOLET[0]) * nr
    col[o + 1] = VIOLET[1] + (LILAC[1] - VIOLET[1]) * nr
    col[o + 2] = VIOLET[2] + (LILAC[2] - VIOLET[2]) * nr
  }
  col[o + 3] = (bright ? 1 : 0.32) * (0.35 + nr * 0.65)
  pos[o + 3] = (bright ? 4.6 : 1.3 + r * 0.7) * (0.55 + nr * 0.9)
}

export function arriveFast(n: number, count: number, l: Layout): Formation {
  const k = Math.min(n, count)
  const base = constellationFlat(count, 7)
  const rnd = random(53)
  const tr = trigOf(heroPlacement(l.phone))
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const bo = i * 3
    const bx = base[bo]
    const by = base[bo + 1]
    const bz = base[bo + 2]
    const d = Math.hypot(bx, by) || 1
    const f = 2.6 + rnd() * 2
    const px = ((bx / d) * 16 * f) / 3 + (rnd() - 0.5) * 6
    const py = ((by / d) * 10 * f) / 3 + (rnd() - 0.5) * 6
    const pz = bz - 14 - rnd() * 8
    const o = i * 4
    writeCloudPoint(pos, col, o, bz, i, 0.5)
    writePlaced(pos, o, px, py, pz, pos[o + 3], tr)
    col[o + 3] = 0
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function cloudFast(n: number, count: number, l: Layout, tighten = 1): Formation {
  const k = Math.min(n, count)
  const base = constellationFlat(count, 7)
  const rnd = random(31)
  const tr = trigOf(heroPlacement(l.phone))
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const bo = i * 3
    const o = i * 4
    writeCloudPoint(pos, col, o, base[bo + 2], i, rnd())
    writePlaced(pos, o, base[bo] * tighten, base[bo + 1] * tighten, base[bo + 2], pos[o + 3], tr)
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function logoFast(n: number, count: number, l: Layout, s: MeshSample): Formation {
  const k = Math.min(n, count)
  const base = constellationFlat(count, 7)
  const rnd = random(71)
  const pl = logoPlacement(l)
  const trLogo = trigOf(pl)
  const trHero = trigOf(heroPlacement(l.phone))
  const onLogo = Math.floor(count * 0.72)
  const ptsLen = s.pts.length
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const o = i * 4
    if (i < onLogo && ptsLen) {
      const q = s.pts[i % ptsLen]
      const zj = (rnd() - 0.5) * 0.08
      writePlaced(pos, o, q.x * pl.height, q.y * pl.height, q.z * pl.height + zj, q.gold ? 3.4 : 2.9, trLogo)
      const t = q.gold ? rnd() : rnd() * 0.45
      const aRgb = q.gold ? AMBER : VIOLET
      const bRgb = q.gold ? GOLD : LILAC
      col[o] = aRgb[0] + (bRgb[0] - aRgb[0]) * t
      col[o + 1] = aRgb[1] + (bRgb[1] - aRgb[1]) * t
      col[o + 2] = aRgb[2] + (bRgb[2] - aRgb[2]) * t
      col[o + 3] = q.gold ? 1 : 0.9
    } else {
      const bo = i * 3
      writeCloudPoint(pos, col, o, base[bo + 2], i + BRIGHT, rnd())
      writePlaced(pos, o, base[bo] * 1.6, base[bo + 1] * 1.6, base[bo + 2] * 1.2, pos[o + 3], trHero)
      col[o + 3] *= 0.55
    }
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function glyphFast(n: number, count: number, l: Layout, s: GlyphSample, accentHex: string, door = false): Formation {
  const k = Math.min(n, count)
  const accent = door ? GOLD : rgb(accentHex)
  const rnd = random(door ? 91 : 97)
  const pl = glyphPlacement(l)
  const tr = trigOf(pl)
  const base = constellationFlat(count, 11)
  const onGlyph = Math.floor(count * (door ? 0.5 : 0.62))
  const ptsLen = s.pts.length
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  const tr0 = door ? GOLD[0] : 1
  const tr1 = door ? GOLD[1] : 1
  const tr2 = door ? GOLD[2] : 1
  for (let i = 0; i < k; i++) {
    const o = i * 4
    if (i < onGlyph && ptsLen) {
      const q = s.pts[i % ptsLen]
      const z = (rnd() - 0.5) * 0.5
      const jx = (rnd() - 0.5) * 0.05
      const jy = (rnd() - 0.5) * 0.05
      const t = Math.min(1, Math.max(0, q.x + 0.5))
      const mt = door ? t * 0.6 : 0.08 + t * 0.2
      const sz = 3.6 + rnd() * 1.4
      writePlaced(pos, o, q.x * pl.height + jx, q.y * pl.height + jy, z, sz, tr)
      col[o] = accent[0] + (tr0 - accent[0]) * mt
      col[o + 1] = accent[1] + (tr1 - accent[1]) * mt
      col[o + 2] = accent[2] + (tr2 - accent[2]) * mt
      col[o + 3] = 1
    } else {
      const bz = base[i * 3 + 2]
      const r = 0.55 + rnd() * 0.35
      const a = rnd() * Math.PI * 2
      const mt = rnd() * 0.5
      const alpha = 0.22 + rnd() * 0.2
      const sz = 1.2 + rnd() * 1.2
      writePlaced(pos, o, Math.cos(a) * r * pl.height * 0.95 + bz * 0.05, Math.sin(a) * r * pl.height * 0.8, bz * 0.35, sz, tr)
      col[o] = VIOLET[0] + (accent[0] - VIOLET[0]) * mt
      col[o + 1] = VIOLET[1] + (accent[1] - VIOLET[1]) * mt
      col[o + 2] = VIOLET[2] + (accent[2] - VIOLET[2]) * mt
      col[o + 3] = alpha
    }
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function bedFast(n: number, count: number, l: Layout): Formation {
  const k = Math.min(n, count)
  const rnd = random(151)
  const hw = halfWidth(l)
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const x = (rnd() - 0.5) * hw * 2.3
    const z = 3 - rnd() * 9
    const lift = Math.pow(rnd(), 2.2) * HH * 0.42
    const y = -HH * 0.98 + lift + Math.sin(x * 0.45 + z * 0.3) * 0.28 + Math.sin(x * 1.3) * 0.08
    const bright = i % 7 === 0
    const t = Math.min(1, lift / (HH * 0.42))
    const o = i * 4
    pos[o] = x
    pos[o + 1] = y
    pos[o + 2] = z
    if (bright) {
      const mt = rnd()
      col[o] = AMBER[0] + (GOLD[0] - AMBER[0]) * mt
      col[o + 1] = AMBER[1] + (GOLD[1] - AMBER[1]) * mt
      col[o + 2] = AMBER[2] + (GOLD[2] - AMBER[2]) * mt
      col[o + 3] = 0.95 * (1 - t * 0.6)
      pos[o + 3] = 3.8
    } else {
      const mt = 0.3 + t * 0.6
      col[o] = LILAC[0] + (VIOLET[0] - LILAC[0]) * mt
      col[o + 1] = LILAC[1] + (VIOLET[1] - LILAC[1]) * mt
      col[o + 2] = LILAC[2] + (VIOLET[2] - LILAC[2]) * mt
      col[o + 3] = 0.5 * (1 - t * 0.6)
      pos[o + 3] = 1.6 + rnd() * 1.4
    }
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function horizonFast(n: number, count: number, l: Layout): Formation {
  const k = Math.min(n, count)
  const rnd = random(113)
  const hw = halfWidth(l)
  const cols = Math.round(Math.sqrt(count * 2.2))
  const rows = Math.ceil(count / cols)
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const row = Math.floor(i / cols)
    const c = i % cols
    const d = row / rows
    const z = 6 - Math.pow(d, 0.8) * 70
    const x = (c / cols - 0.5) * (hw * 2.4 + (6 - z) * 1.6) + (rnd() - 0.5) * 0.3
    const y = -HH * 0.78 + Math.sin(x * 0.35 + z * 0.22) * 0.25 + (rnd() - 0.5) * 0.05
    const line = c % 9 === 0 || row % 7 === 0
    const fade = 1 - d * 0.85
    const o = i * 4
    pos[o] = x
    pos[o + 1] = y
    pos[o + 2] = z
    pos[o + 3] = line ? 3.6 : 2.2
    const aRgb: Rgb = line ? GOLD : LILAC
    const bRgb: Rgb = line ? AMBER : VIOLET
    col[o] = aRgb[0] + (bRgb[0] - aRgb[0]) * d
    col[o + 1] = aRgb[1] + (bRgb[1] - aRgb[1]) * d
    col[o + 2] = aRgb[2] + (bRgb[2] - aRgb[2]) * d
    col[o + 3] = (line ? 0.9 : 0.42) * fade
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}

export function photoFast(n: number, count: number, l: Layout, s: PhotoSample, rect: Rect): Formation {
  const rnd = random(131)
  const hw = halfWidth(l)
  const toX = (px: number) => (px / l.w) * 2 * hw - hw
  const toY = (py: number) => HH - (py / l.h) * 2 * HH
  const x0 = toX(rect.cx - rect.w / 2)
  const x1 = toX(rect.cx + rect.w / 2)
  const y0 = toY(rect.cy - rect.h / 2)
  const y1 = toY(rect.cy + rect.h / 2)
  const cells = Math.min(s.cols * s.rows, count)
  const k = Math.min(n, Math.min(count, cells + Math.floor(count * 0.08)))
  const size = Math.max(2.2, ((x1 - x0) / s.cols) * (l.h / (2 * HH)) * 1.45)
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  for (let i = 0; i < k; i++) {
    const o = i * 4
    if (i < cells) {
      const cx = i % s.cols
      const cy = Math.floor(i / s.cols)
      const r = s.rgba[o] / 255
      const g = s.rgba[o + 1] / 255
      const b = s.rgba[o + 2] / 255
      const lum = 0.3 * r + 0.59 * g + 0.11 * b
      pos[o] = x0 + ((cx + 0.5) / s.cols) * (x1 - x0)
      pos[o + 1] = y0 + ((cy + 0.5) / s.rows) * (y1 - y0)
      pos[o + 2] = (rnd() - 0.5) * 0.12
      pos[o + 3] = size
      col[o] = r
      col[o + 1] = g
      col[o + 2] = b
      col[o + 3] = 0.55 + lum * 0.45
    } else {
      pos[o] = (rnd() - 0.5) * hw * 2.4
      pos[o + 1] = (rnd() - 0.5) * HH * 2.2
      pos[o + 2] = -4 - rnd() * 10
      pos[o + 3] = 1.4
      const mt = rnd()
      col[o] = VIOLET[0] + (LILAC[0] - VIOLET[0]) * mt
      col[o + 1] = VIOLET[1] + (LILAC[1] - VIOLET[1]) * mt
      col[o + 2] = VIOLET[2] + (LILAC[2] - VIOLET[2]) * mt
      col[o + 3] = 0.25
    }
  }
  fillTwins(pos, col, k, n)
  return { pos, col, count: k }
}
