// The DOM half of sample.ts sampleGlyph, for the mobile world: the worker sends the glyph's SVG (glyphSvg.ts, the same
// markup sampleGlyph draws) and gets back its pixels, drawn exactly as sampleGlyph draws them; it then runs the same
// `spread` on them, so the samples match desktop. Kept free of world imports so the phone's host chunk shares nothing
// with the desktop world chunk.
export async function rasterSvg(svg: string, size: number): Promise<Uint8ClampedArray> {
  const im = new Image()
  im.crossOrigin = 'anonymous'
  im.decoding = 'async'
  im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  await im.decode()
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const x = c.getContext('2d', { willReadFrequently: true })!
  x.drawImage(im, 0, 0, size, size)
  return x.getImageData(0, 0, size, size).data
}
