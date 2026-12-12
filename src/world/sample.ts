// Samples for the formations drawn from real files. The pixel sampler (`spread`) is ported from VIC ENP
// `src/world/logo.ts` and the image loading from `src/world/sample.ts`; the mesh sampler is new: it spreads points over
// the triangles of the club's 3D logo (converted from the attached Blender file to /models/hoi-logo.glb).

import type { BufferGeometry, Group, Mesh } from 'three'
import { random } from './cloud'
import { photoGrid, type GlyphSample, type MeshSample, type PhotoSample } from './formations'
import { GLYPHS, type GlyphKey } from './glyphs'

export type Pixels = { w: number; h: number; data: Uint8ClampedArray }

const load = (src: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const im = new Image()
    im.crossOrigin = 'anonymous'
    im.decoding = 'async'
    im.onload = () => ok(im)
    im.onerror = fail
    im.src = src
  })

function pixels(im: CanvasImageSource, w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(im, 0, 0, w, h)
  return x.getImageData(0, 0, w, h).data
}

const FILLED = 160

/** k pixels spread evenly over the file's filled area: one per cell of a grid sized to the area, jittered in its cell. */
export function spread({ w: W, h: H, data: px }: Pixels, k: number): number[] {
  const filled: number[] = []
  for (let i = 0; i < W * H; i++) if (px[i * 4 + 3] > FILLED) filled.push(i)
  if (!filled.length) throw new Error('nothing filled to sample')
  const rnd = random(19)
  const cell = Math.sqrt(filled.length / k)
  const pick: number[] = []
  for (let gy = 0; gy < H; gy += cell)
    for (let gx = 0; gx < W; gx += cell) {
      for (let t = 0; t < 6; t++) {
        const x = Math.min(W - 1, Math.floor(gx + rnd() * cell))
        const y = Math.min(H - 1, Math.floor(gy + rnd() * cell))
        const i = y * W + x
        if (px[i * 4 + 3] > FILLED) {
          pick.push(i)
          break
        }
      }
    }
  while (pick.length > k) pick.splice(Math.floor(rnd() * pick.length), 1)
  while (pick.length < k) pick.push(filled[Math.floor(rnd() * filled.length)])
  return pick
}

/** A department glyph drawn thick on a canvas, then sampled: the formation keeps the icon's strokes. */
export async function sampleGlyph(key: GlyphKey | 'house', k: number): Promise<GlyphSample> {
  const inner =
    key === 'house'
      ? '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
      : GLYPHS[key]
  const S = 360
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="-1 -1 26 26" fill="none" stroke="#fff" stroke-width="${key === 'house' ? 1.5 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
  const im = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`)
  const px = { w: S, h: S, data: pixels(im, S, S) }
  return { pts: spread(px, k).map((i) => ({ x: ((i % S) + 0.5) / S - 0.5, y: 0.5 - (Math.floor(i / S) + 0.5) / S })) }
}

/** An event poster at one pixel per point. */
export async function samplePhoto(src: string, points: number): Promise<PhotoSample> {
  const im = await load(src)
  const { cols, rows } = photoGrid(points, im.naturalWidth / im.naturalHeight)
  return { cols, rows, rgba: pixels(im, cols, rows) }
}

/**
 * k places spread over the logo's triangles, area-weighted, so every part of the model gets its share of points. The
 * brain's meshes are gold, the shield's violet (their Blender materials, MAT_Logo_GoldBrain and MAT_Logo_PurpleShield).
 */
export function sampleMesh(root: Group, k: number): MeshSample {
  const tris: { a: number[]; b: number[]; c: number[]; gold: boolean; area: number }[] = []
  let min = Infinity
  let max = -Infinity
  root.updateMatrixWorld(true)
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const g = m.geometry as BufferGeometry
    const pos = g.getAttribute('position')
    const idx = g.getIndex()
    const gold = /brain/i.test(m.name) || /gold/i.test((m.material as { name?: string }).name ?? '')
    const v = (i: number) => [pos.getX(i), pos.getY(i), pos.getZ(i)]
    const count = idx ? idx.count : pos.count
    for (let t = 0; t < count; t += 3) {
      const a = v(idx ? idx.getX(t) : t)
      const b = v(idx ? idx.getX(t + 1) : t + 1)
      const c = v(idx ? idx.getX(t + 2) : t + 2)
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2]
      const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2]
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx
      const area = Math.hypot(nx, ny, nz) / 2
      // the faces turned to the camera carry the logo; the thin sides and the back get a little
      const facing = nz / (area * 2 || 1)
      tris.push({ a, b, c, gold, area: area * (facing > 0.3 ? 1 : 0.18) })
      for (const p of [a, b, c]) {
        min = Math.min(min, p[1])
        max = Math.max(max, p[1])
      }
    }
  })
  const H = max - min || 1
  const mid = (max + min) / 2
  const cum: number[] = []
  let acc = 0
  for (const t of tris) cum.push((acc += t.area))
  const rnd = random(23)
  const pts: MeshSample['pts'] = []
  for (let i = 0; i < k; i++) {
    const r = rnd() * acc
    let lo = 0
    let hi = cum.length - 1
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (cum[m] < r) lo = m + 1
      else hi = m
    }
    const t = tris[lo]
    let u = rnd()
    let w = rnd()
    if (u + w > 1) {
      u = 1 - u
      w = 1 - w
    }
    const p = [0, 1, 2].map((j) => t.a[j] + (t.b[j] - t.a[j]) * u + (t.c[j] - t.a[j]) * w)
    pts.push({ x: p[0] / H, y: (p[1] - mid) / H, z: p[2] / H, gold: t.gold })
  }
  return { pts }
}
