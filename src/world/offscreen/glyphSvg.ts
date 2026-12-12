import { GLYPHS, type GlyphKey } from '../glyphs'

// sample.ts sampleGlyph's SVG, built in the mobile world's worker and rasterised on the main thread (raster.ts).

export const GLYPH_SIZE = 360

const HOUSE = '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'

export function glyphSvg(key: GlyphKey | 'house') {
  const S = GLYPH_SIZE
  const inner = key === 'house' ? HOUSE : GLYPHS[key]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="-1 -1 26 26" fill="none" stroke="#fff" stroke-width="${key === 'house' ? 1.5 : 1.9}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
}
