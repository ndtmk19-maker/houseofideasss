// The score: turns the store into what the field holds. Architecture from VIC ENP `src/world/score.ts` (two
// formations and a blend per act, a hard snap with a flash on each cut); the choreography is House of Ideas' own:
//
//   the logo gathers  →  breaks into the idea cloud  →  the house door  →  six department cuts  →  the horizon
//   →  the latest event poster resolves  →  the horizon carries the program  →  the cloud regathers into the logo.

import { DEPARTMENTS } from '../content/departments'
import { DEPT_STEPS, stepAt } from './steps'

export const DEPTS = ['hr', 'it', 'er', 'ia', 'sec', 'mkt'] as const
export type Key = 'arrive' | 'logo' | 'bed' | 'cloud' | 'tight' | 'house' | 'horizon' | 'photo' | `dept-${(typeof DEPTS)[number]}`

export type Frame = {
  a: Key
  b: Key
  /** 0 = all a, 1 = all b */
  mix: number
  /** per-point stagger of the blend */
  stag: number
  /** a hard cut: the key that just landed, flashes once */
  snap: string | null
  drift: number
  lean: number
  sway: number
  turn: number
  camZ: number
  dim: number
  /** the solid 3D logo's presence, 0..1 */
  solid: number
  /** the ground under the field: night, or a lift of it on every second department cut */
  ground: null | { color: string; alpha: number }
}

export type ScoreIn = {
  act: string
  progress: number
  hero: number
  gather: number
  lit: number
  ready: { logo: boolean; glyphs: boolean; photo: boolean }
}

const ease = (t: number) => t * t * (3 - 2 * t)
const span = (p: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))))
const groundTint = (hex: string, strength = 0.15): string => {
  const n = parseInt(hex.slice(1), 16)
  const mix = (c: number, base: number) => Math.round(base + (c - base) * strength)
  const r = mix(n >> 16, 11)
  const g = mix((n >> 8) & 255, 8)
  const b = mix(n & 255, 18)
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

const base: Omit<Frame, 'a' | 'b' | 'mix'> = { stag: 0.3, snap: null, drift: 1, lean: 1, sway: 0, turn: 0, camZ: 14, dim: 1, solid: 0, ground: null }

export function score(s: ScoreIn): Frame {
  const logoKey: Key = s.ready.logo ? 'logo' : 'cloud'
  switch (s.act) {
    case 'top': {
      if (s.gather < 1) return { ...base, a: 'arrive', b: logoKey, mix: s.gather, stag: 0.45, lean: 0.4, sway: 1 }
      // the solid logo materialises inside its points, which then step out of its way: they sink into a low drift
      // along the bottom (the bed) that still leans to the pointer. On scroll the solid steps back and the bed rises
      // into the idea cloud.
      const out = span(s.hero, 0.25, 1)
      const solid = s.lit * (1 - span(s.hero, 0, 0.35))
      if (out <= 0) return { ...base, a: logoKey, b: 'bed', mix: s.ready.logo ? ease(s.lit) : 0, stag: 0.6, lean: 1, sway: 1 - s.lit, drift: 0.6 + s.lit * 0.4, solid }
      return { ...base, a: 'bed', b: 'cloud', mix: out, stag: 0.5, lean: 1, sway: 0, solid }
    }
    case 'about':
      return { ...base, a: 'cloud', b: 'cloud', mix: 1, turn: s.progress * 0.7, camZ: 14 - s.progress * 2.5 }
    case 'numbers':
      return { ...base, a: 'cloud', b: 'tight', mix: span(s.progress, 0, 0.8), turn: 0.7 + s.progress * 0.3, camZ: 11.5 + s.progress * 2.5 }
    case 'departments': {
      const { i, t } = stepAt(DEPT_STEPS, s.progress)
      if (!s.ready.glyphs) return { ...base, a: 'tight', b: 'cloud', mix: 1, dim: 0.7 }
      if (i === 0) return { ...base, a: 'tight', b: 'house', mix: span(t, 0, 0.75), stag: 0.5, sway: 1, lean: 0.6, turn: 1 - span(t, 0, 0.6) }
      if (i <= DEPTS.length) {
        const dept = DEPTS[i - 1]
        const k = `dept-${dept}` as Key
        const accent = DEPARTMENTS.find((d) => d.glyph === dept)?.accent
        return {
          ...base,
          a: k,
          b: k,
          mix: 1,
          snap: k,
          sway: 1,
          lean: 0.5,
          drift: 0.55,
          ground: accent ? { color: groundTint(accent, 0.15), alpha: 0.85 } : null,
        }
      }
      const last = `dept-${DEPTS[DEPTS.length - 1]}` as Key
      return { ...base, a: last, b: 'horizon', mix: span(t, 0, 0.9), stag: 0.4, lean: 0.3 }
    }
    case 'spotlight': {
      if (!s.ready.photo) return { ...base, a: 'horizon', b: 'horizon', mix: 1, lean: 0.3 }
      const into = span(s.progress, 0.05, 0.42)
      const back = span(s.progress, 0.78, 1)
      if (back > 0) return { ...base, a: 'photo', b: 'horizon', mix: back, stag: 0.35, lean: 0.2, drift: 0.4 }
      return { ...base, a: 'horizon', b: 'photo', mix: into, stag: 0.4, lean: 0.15, drift: 1 - into * 0.85 }
    }
    case 'events':
      return { ...base, a: 'horizon', b: 'horizon', mix: 1, lean: 0.4, dim: 0.65 }
    case 'formations':
    case 'voices':
    case 'partners':
      return { ...base, a: 'horizon', b: 'cloud', mix: span(s.progress, 0, 0.6), lean: 0.6, dim: 0.5, camZ: 15 }
    case 'reviews':
      return { ...base, a: 'cloud', b: 'cloud', mix: 1, dim: 0.5, turn: s.progress * 0.5, camZ: 15 }
    case 'close': {
      // the cloud regathers into the logo, the solid returns, and the points settle into the bed again
      const back = span(s.progress, 0.12, 0.7)
      const settle = span(s.progress, 0.72, 0.95)
      const solid = span(s.progress, 0.62, 0.85)
      if (settle > 0) return { ...base, a: logoKey, b: 'bed', mix: settle, stag: 0.6, sway: 1 - settle, lean: 1, solid }
      return { ...base, a: 'cloud', b: logoKey, mix: back, stag: 0.5, sway: back, lean: 1 - back * 0.5, drift: 1 - back * 0.6, solid }
    }
    default:
      return { ...base, a: 'cloud', b: 'cloud', mix: 1, dim: 0.5 }
  }
}
