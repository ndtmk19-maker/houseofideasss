// The formations: every shape the field holds, as plain functions that return target positions and colours for the
// same set of points. The architecture (one buffer, `build`, `place`, twins at a = 0 past a formation's count) is ported
// from VIC ENP `src/world/formations.ts`; the shapes are House of Ideas' own: the 3D logo's surface (sampled from the
// club's Blender model), the house door, the six department glyphs, the horizon and the event poster.

import { constellation, heroPlacement, random } from './cloud'

/** x, y, z, size per point, then r, g, b, a per point. */
export type Formation = { pos: Float32Array; col: Float32Array; count: number }
export type Layout = { phone: boolean; w: number; h: number }

/** The page's camera: z 14, fov 45. Half the visible height at z = 0. */
export const CAM_Z = 14
export const HH = CAM_Z * Math.tan(Math.PI / 8)
export const halfWidth = (l: Layout) => HH * (l.w / l.h)

type Vec = [number, number, number]
export type Rgb = [number, number, number]

export const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
export const GOLD = rgb('#FFD524')
export const AMBER = rgb('#ECB602')
export const VIOLET = rgb('#7F11E0')
export const LILAC = rgb('#B58CFF')
const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]

/** Scale, then rotate (three's XYZ Euler order), then move. */
export type Placement = { scale: number; rotation: readonly [number, number, number]; position: readonly [number, number, number] }
export function place([x, y, z]: Vec, { scale, rotation: [rx, ry, rz], position: [px, py, pz] }: Placement): Vec {
  x *= scale
  y *= scale
  z *= scale
  let c = Math.cos(rz)
  let s = Math.sin(rz)
  ;[x, y] = [x * c - y * s, x * s + y * c]
  c = Math.cos(ry)
  s = Math.sin(ry)
  ;[x, z] = [x * c + z * s, -x * s + z * c]
  c = Math.cos(rx)
  s = Math.sin(rx)
  ;[y, z] = [y * c - z * s, y * s + z * c]
  return [x + px, y + py, z + pz]
}

/** Fills a formation: `at(i)` gives each point inside the count; the rest copy a twin and stay dark. */
function build(n: number, count: number, at: (i: number) => { p: Vec; c: Rgb; a: number; s: number }): Formation {
  const pos = new Float32Array(n * 4)
  const col = new Float32Array(n * 4)
  const k = Math.min(n, count)
  for (let i = 0; i < k; i++) {
    const { p, c, a, s } = at(i)
    pos.set([p[0], p[1], p[2], s], i * 4)
    col.set([c[0], c[1], c[2], a], i * 4)
  }
  for (let i = k; i < n; i++) {
    const t = (i % k) * 4
    pos.set([pos[t], pos[t + 1], pos[t + 2], pos[t + 3]], i * 4)
    col.set([col[t], col[t + 1], col[t + 2], 0], i * 4)
  }
  return { pos, col, count: k }
}

// ---------- the idea cloud ----------

/** The brightest share of the cloud: the "ideas", against the faint dust. */
export const BRIGHT = 900
const near = (z: number) => Math.min(1, Math.max(0, (z + 6) / 12))
/** violet far, gold near: an idea lights up as it comes closer */
function cloudPoint(b: Vec, i: number, r: number) {
  const nr = near(b[2])
  const bright = i < BRIGHT
  return {
    c: bright ? mixRgb(LILAC, GOLD, Math.pow(nr, 1.4)) : mixRgb(VIOLET, LILAC, nr),
    a: (bright ? 1 : 0.32) * (0.35 + nr * 0.65),
    s: (bright ? 4.6 : 1.3 + r * 0.7) * (0.55 + nr * 0.9),
  }
}

export function cloud(n: number, count: number, l: Layout, tighten = 1): Formation {
  const base = constellation(count, 7)
  const rnd = random(31)
  const pl = heroPlacement(l.phone)
  return build(n, count, (i) => {
    const b = base[i]
    return { p: place([b[0] * tighten, b[1] * tighten, b[2]], pl), ...cloudPoint(b, i, rnd()) }
  })
}

/** Where each point starts the gather: past the edge of the screen along its own arm, and behind the focus. */
export function arrive(n: number, count: number, l: Layout): Formation {
  const base = constellation(count, 7)
  const rnd = random(53)
  const pl = heroPlacement(l.phone)
  return build(n, count, (i) => {
    const b = base[i]
    const d = Math.hypot(b[0], b[1]) || 1
    const k = 2.6 + rnd() * 2
    const p: Vec = [((b[0] / d) * 16 * k) / 3 + (rnd() - 0.5) * 6, ((b[1] / d) * 10 * k) / 3 + (rnd() - 0.5) * 6, b[2] - 14 - rnd() * 8]
    return { p: place(p, pl), ...cloudPoint(b, i, 0.5), a: 0 }
  })
}

// ---------- the 3D logo (sampled from the club's Blender model) ----------

/** Places on the model's surface in its own units (1 = the logo's height), each in its material's colour. */
export type MeshSample = { pts: { x: number; y: number; z: number; gold: boolean }[] }

/** The logo's place: the right of the headline on desktop, the top of the screen on a phone. Shared with the solid mesh. */
export const logoPlacement = (l: Layout): Placement & { height: number } => {
  if (l.phone) return { height: Math.min(4, HH * 0.46), scale: 1, rotation: [0, 0, 0], position: [0, HH * 0.5, 0] }
  const hw = halfWidth(l)
  return { height: 7.4, scale: 1, rotation: [0, -0.22, 0], position: [Math.min(hw * 0.5, 5.4), 0.15, 0] }
}

export function logo(n: number, count: number, l: Layout, s: MeshSample): Formation {
  const base = constellation(count, 7)
  const rnd = random(71)
  const pl = logoPlacement(l)
  const hero = heroPlacement(l.phone)
  const onLogo = Math.floor(count * 0.72)
  return build(n, count, (i) => {
    if (i < onLogo && s.pts.length) {
      const q = s.pts[i % s.pts.length]
      const p = place([q.x * pl.height, q.y * pl.height, q.z * pl.height + (rnd() - 0.5) * 0.08], pl)
      const c = q.gold ? mixRgb(AMBER, GOLD, rnd()) : mixRgb(VIOLET, LILAC, rnd() * 0.45)
      return { p, c, a: q.gold ? 1 : 0.9, s: q.gold ? 3.4 : 2.9 }
    }
    const b = base[i]
    const look = cloudPoint(b, i + BRIGHT, rnd())
    return { p: place([b[0] * 1.6, b[1] * 1.6, b[2] * 1.2], hero), ...look, a: look.a * 0.55 }
  })
}

// ---------- drawn glyphs: the house door and the six departments ----------

/** A glyph's places, x and y centred, 1 = the glyph's height. */
export type GlyphSample = { pts: { x: number; y: number }[] }

export const glyphPlacement = (l: Layout): Placement & { height: number } => {
  if (l.phone) return { height: Math.min(3.6, HH * 0.5), scale: 1, rotation: [0.12, -0.2, 0], position: [0, HH * 0.4, 0] }
  const hw = halfWidth(l)
  return { height: 6.8, scale: 1, rotation: [0.14, -0.32, -0.04], position: [Math.min(hw * 0.52, 5.6), 0.35, 0] }
}

export function glyph(n: number, count: number, l: Layout, s: GlyphSample, accent: Rgb, door = false): Formation {
  const rnd = random(door ? 91 : 97)
  const pl = glyphPlacement(l)
  const base = constellation(count, 11)
  const onGlyph = Math.floor(count * (door ? 0.5 : 0.62))
  return build(n, count, (i) => {
    if (i < onGlyph && s.pts.length) {
      const q = s.pts[i % s.pts.length]
      const z = (rnd() - 0.5) * 0.5
      const p = place([q.x * pl.height + (rnd() - 0.5) * 0.05, q.y * pl.height + (rnd() - 0.5) * 0.05, z], pl)
      const t = Math.min(1, Math.max(0, q.x + 0.5))
      return { p, c: mixRgb(accent, door ? GOLD : [1, 1, 1], door ? t * 0.6 : 0.08 + t * 0.2), a: 1, s: 3.6 + rnd() * 1.4 }
    }
    // the rest hangs as a faint halo around the shape, a shell the glyph sits inside
    const b = base[i]
    const r = 0.55 + rnd() * 0.35
    const a = rnd() * Math.PI * 2
    const p = place([Math.cos(a) * r * pl.height * 0.95 + b[2] * 0.05, Math.sin(a) * r * pl.height * 0.8, b[2] * 0.35], pl)
    return { p, c: mixRgb(VIOLET, accent, rnd() * 0.5), a: 0.22 + rnd() * 0.2, s: 1.2 + rnd() * 1.2 }
  })
}

// ---------- the bed: once the solid logo stands, its points settle into a low drift along the bottom ----------

export function bed(n: number, count: number, l: Layout): Formation {
  const rnd = random(151)
  const hw = halfWidth(l)
  return build(n, count, (i) => {
    const x = (rnd() - 0.5) * hw * 2.3
    const z = 3 - rnd() * 9
    const lift = Math.pow(rnd(), 2.2) * HH * 0.42
    const y = -HH * 0.98 + lift + Math.sin(x * 0.45 + z * 0.3) * 0.28 + Math.sin(x * 1.3) * 0.08
    const bright = i % 7 === 0
    const t = Math.min(1, lift / (HH * 0.42))
    return {
      p: [x, y, z],
      c: bright ? mixRgb(AMBER, GOLD, rnd()) : mixRgb(LILAC, VIOLET, 0.3 + t * 0.6),
      a: (bright ? 0.95 : 0.5) * (1 - t * 0.6),
      s: bright ? 3.8 : 1.6 + rnd() * 1.4,
    }
  })
}

// ---------- the horizon: the field lies down into a floor that runs to the distance ----------

export function horizon(n: number, count: number, l: Layout): Formation {
  const rnd = random(113)
  const hw = halfWidth(l)
  const cols = Math.round(Math.sqrt(count * 2.2))
  return build(n, count, (i) => {
    const row = Math.floor(i / cols)
    const col = i % cols
    const rows = Math.ceil(count / cols)
    const d = row / rows // 0 near, 1 far
    const z = 6 - Math.pow(d, 0.8) * 70
    const x = (col / cols - 0.5) * (hw * 2.4 + (6 - z) * 1.6) + (rnd() - 0.5) * 0.3
    const y = -HH * 0.78 + Math.sin(x * 0.35 + z * 0.22) * 0.25 + (rnd() - 0.5) * 0.05
    const line = col % 9 === 0 || row % 7 === 0
    const fade = 1 - d * 0.85
    return { p: [x, y, z], c: line ? mixRgb(GOLD, AMBER, d) : mixRgb(LILAC, VIOLET, d), a: (line ? 0.9 : 0.42) * fade, s: line ? 3.6 : 2.2 }
  })
}

// ---------- the event poster: the field resolves into the photo laid out by the Spotlight act ----------

export type PhotoSample = { cols: number; rows: number; rgba: Uint8ClampedArray }
export type Rect = { cx: number; cy: number; w: number; h: number }

/** A grid of about `points` cells with the photo's aspect ratio. */
export function photoGrid(points: number, aspect: number) {
  const rows = Math.max(1, Math.round(Math.sqrt(points / aspect)))
  return { cols: Math.max(1, Math.round(rows * aspect)), rows }
}

export function photo(n: number, count: number, l: Layout, s: PhotoSample, rect: Rect): Formation {
  const rnd = random(131)
  const hw = halfWidth(l)
  const toX = (px: number) => (px / l.w) * 2 * hw - hw
  const toY = (py: number) => HH - (py / l.h) * 2 * HH
  const x0 = toX(rect.cx - rect.w / 2)
  const x1 = toX(rect.cx + rect.w / 2)
  const y0 = toY(rect.cy - rect.h / 2)
  const y1 = toY(rect.cy + rect.h / 2)
  const cells = Math.min(s.cols * s.rows, count)
  const size = Math.max(2.2, ((x1 - x0) / s.cols) * (l.h / (2 * HH)) * 1.45)
  return build(n, Math.min(count, cells + Math.floor(count * 0.08)), (i) => {
    if (i < cells) {
      const cx = i % s.cols
      const cy = Math.floor(i / s.cols)
      const k = i * 4
      const c: Rgb = [s.rgba[k] / 255, s.rgba[k + 1] / 255, s.rgba[k + 2] / 255]
      const lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]
      const p: Vec = [x0 + ((cx + 0.5) / s.cols) * (x1 - x0), y0 + ((cy + 0.5) / s.rows) * (y1 - y0), (rnd() - 0.5) * 0.12]
      return { p, c, a: 0.55 + lum * 0.45, s: size }
    }
    const p: Vec = [(rnd() - 0.5) * hw * 2.4, (rnd() - 0.5) * HH * 2.2, -4 - rnd() * 10]
    return { p, c: mixRgb(VIOLET, LILAC, rnd()), a: 0.25, s: 1.4 }
  })
}
