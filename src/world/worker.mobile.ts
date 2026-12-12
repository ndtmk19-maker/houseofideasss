import { DEPARTMENTS } from '../content/departments'
import { random } from './cloud'
import type { Formation, GlyphSample, Layout, MeshSample, PhotoSample, Rect } from './formations'
import { arriveFast, bedFast, cloudFast, glyphFast, horizonFast, logoFast, photoFast } from './formations.fast'
import { GLYPHS, type GlyphKey } from './glyphs'
import { spread } from './sample'
import type { Key } from './score'
import type { Budget } from './tier'

export type RawMeshPart = {
  pos: Float32Array
  idx: Uint16Array | Uint32Array | null
  gold: boolean
}

export type WorkerIn =
  | { type: 'init'; layout: Layout; budget: Budget; n: number }
  | { type: 'layout'; layout: Layout }
  | { type: 'sampleMesh'; parts: RawMeshPart[]; k: number }
  | { type: 'sampleGlyph'; key: GlyphKey | 'house'; k: number }
  | { type: 'glyphPixels'; key: GlyphKey | 'house'; size: number; data: Uint8ClampedArray; k: number }
  | { type: 'photoPixels'; cols: number; rows: number; rgba: Uint8ClampedArray; rect: Rect }
  | { type: 'build'; key: Key; layoutKey: string; rect?: Rect | null }

export type WorkerOut =
  | { type: 'meshReady' }
  | { type: 'glyphReady'; key: GlyphKey | 'house' }
  | { type: 'needGlyphPixels'; key: GlyphKey | 'house'; k: number }
  | { type: 'formation'; key: Key; layoutKey: string; pos: Float32Array; col: Float32Array; count: number }

let layout: Layout = { phone: true, w: 390, h: 844 }
let budget: Budget = { hero: 5000, cuts: 8000, peak: 11000 }
let N = 11000
let meshSample: MeshSample | null = null
const glyphSamples: Partial<Record<GlyphKey | 'house', GlyphSample>> = {}
let photoSample: PhotoSample | null = null
let lastRect: Rect | null = null

const countOf = (k: Key) => (k === 'photo' ? budget.peak : k.startsWith('dept') || k === 'house' || k === 'horizon' ? budget.cuts : budget.hero)

function sampleRawMesh(parts: RawMeshPart[], k: number): MeshSample {
  const tris: { ax: number; ay: number; az: number; bx: number; by: number; bz: number; cx: number; cy: number; cz: number; gold: boolean; area: number }[] = []
  let min = Infinity
  let max = -Infinity
  for (const part of parts) {
    const { pos, idx, gold } = part
    const count = idx ? idx.length : pos.length / 3
    for (let t = 0; t < count; t += 3) {
      const ia = (idx ? idx[t] : t) * 3
      const ib = (idx ? idx[t + 1] : t + 1) * 3
      const ic = (idx ? idx[t + 2] : t + 2) * 3
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2]
      const bx = pos[ib], by = pos[ib + 1], bz = pos[ib + 2]
      const cx = pos[ic], cy = pos[ic + 1], cz = pos[ic + 2]
      const ux = bx - ax, uy = by - ay, uz = bz - az
      const wx = cx - ax, wy = cy - ay, wz = cz - az
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx
      const area = Math.hypot(nx, ny, nz) / 2
      const facing = nz / (area * 2 || 1)
      tris.push({ ax, ay, az, bx, by, bz, cx, cy, cz, gold, area: area * (facing > 0.3 ? 1 : 0.18) })
      if (ay < min) min = ay
      if (by < min) min = by
      if (cy < min) min = cy
      if (ay > max) max = ay
      if (by > max) max = by
      if (cy > max) max = cy
    }
  }
  const H = max - min || 1
  const mid = (max + min) / 2
  const cum = new Float64Array(tris.length)
  let acc = 0
  for (let i = 0; i < tris.length; i++) {
    acc += tris[i].area
    cum[i] = acc
  }
  const rnd = random(23)
  const pts: MeshSample['pts'] = new Array(k)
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
    const px = t.ax + (t.bx - t.ax) * u + (t.cx - t.ax) * w
    const py = t.ay + (t.by - t.ay) * u + (t.cy - t.ay) * w
    const pz = t.az + (t.bz - t.az) * u + (t.cz - t.az) * w
    pts[i] = { x: px / H, y: (py - mid) / H, z: pz / H, gold: t.gold }
  }
  return { pts }
}

function buildKey(key: Key, rect?: Rect | null): Formation {
  const c = countOf(key)
  if (key === 'arrive') return arriveFast(N, c, layout)
  if (key === 'logo' && meshSample) return logoFast(N, c, layout, meshSample)
  if (key === 'bed') return bedFast(N, c, layout)
  if (key === 'tight') return cloudFast(N, c, layout, 0.55)
  if (key === 'horizon') return horizonFast(N, c, layout)
  if (key === 'photo' && photoSample && (rect ?? lastRect)) return photoFast(N, c, layout, photoSample, (rect ?? lastRect)!)
  if (key === 'house' && glyphSamples.house) return glyphFast(N, c, layout, glyphSamples.house, '#FFD524', true)
  if (key.startsWith('dept-')) {
    const gk = key.slice(5) as GlyphKey
    const gs = glyphSamples[gk]
    if (gs) {
      const d = DEPARTMENTS.find((x) => x.glyph === gk)
      return glyphFast(N, c, layout, gs, d?.accent ?? '#FFD524', false)
    }
  }
  return cloudFast(N, c, layout)
}

function postFormation(key: Key, layoutKey: string, rect?: Rect | null) {
  const fm = buildKey(key, rect)
  const msg: WorkerOut = { type: 'formation', key, layoutKey, pos: fm.pos, col: fm.col, count: fm.count }
  ;(self as unknown as { postMessage: (msg: unknown, transfer?: Transferable[]) => void }).postMessage(msg, [fm.pos.buffer as ArrayBuffer, fm.col.buffer as ArrayBuffer])
}

let offscreenSvgSupported: boolean | null = null

async function tryRasterizeGlyph(key: GlyphKey | 'house', k: number) {
  if (offscreenSvgSupported === false || typeof OffscreenCanvas === 'undefined' || typeof createImageBitmap === 'undefined') {
    self.postMessage({ type: 'needGlyphPixels', key, k } satisfies WorkerOut)
    return
  }
  try {
    const inner =
      key === 'house'
        ? '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
        : GLYPHS[key]
    const S = 360
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="-1 -1 26 26" fill="none" stroke="#fff" stroke-width="${key === 'house' ? 1.5 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const bmp = await createImageBitmap(blob)
    const canvas = new OffscreenCanvas(S, S)
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('no 2d ctx')
    ctx.drawImage(bmp, 0, 0, S, S)
    bmp.close()
    const data = ctx.getImageData(0, 0, S, S).data
    offscreenSvgSupported = true
    glyphSamples[key] = { pts: spread({ w: S, h: S, data }, k).map((i) => ({ x: ((i % S) + 0.5) / S - 0.5, y: 0.5 - (Math.floor(i / S) + 0.5) / S })) }
    self.postMessage({ type: 'glyphReady', key } satisfies WorkerOut)
  } catch {
    offscreenSvgSupported = false
    self.postMessage({ type: 'needGlyphPixels', key, k } satisfies WorkerOut)
  }
}

self.onmessage = (ev: MessageEvent<WorkerIn>) => {
  const m = ev.data
  switch (m.type) {
    case 'init':
      layout = m.layout
      budget = m.budget
      N = m.n
      break
    case 'layout':
      layout = m.layout
      break
    case 'sampleMesh':
      meshSample = sampleRawMesh(m.parts, m.k)
      self.postMessage({ type: 'meshReady' } satisfies WorkerOut)
      break
    case 'sampleGlyph':
      void tryRasterizeGlyph(m.key, m.k)
      break
    case 'glyphPixels': {
      const S = m.size
      glyphSamples[m.key] = { pts: spread({ w: S, h: S, data: m.data }, m.k).map((i) => ({ x: ((i % S) + 0.5) / S - 0.5, y: 0.5 - (Math.floor(i / S) + 0.5) / S })) }
      self.postMessage({ type: 'glyphReady', key: m.key } satisfies WorkerOut)
      break
    }
    case 'photoPixels':
      photoSample = { cols: m.cols, rows: m.rows, rgba: m.rgba }
      lastRect = m.rect
      break
    case 'build':
      postFormation(m.key, m.layoutKey, m.rect)
      break
  }
}
