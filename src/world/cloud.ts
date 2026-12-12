// The seeded constellation. Ported from VIC ENP `src/world/cloud.ts` (three arms with a dense core), re-tuned for the
// House of Ideas field: wider arms and a softer core, so the idea cloud reads as a nebula around the house.

export type Pt = [x: number, y: number, z: number]

/** Lehmer generator: the same seed gives the same cloud on every visit. */
export function random(seed: number) {
  let s = seed
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}

/** One cloud of three arms with a dense core. A prefix of a longer cloud is the shorter cloud, so tiers share one buffer. */
export function constellation(n: number, seed = 7, rnd = random(seed)): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < n; i++) {
    const r = Math.pow(rnd(), 1.15) * 7.5
    const a = (i % 3) * 2.094 + r * 0.55 + (rnd() - 0.5) * 0.9
    out.push([Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.62 + (rnd() - 0.5) * 0.5, (rnd() - 0.5) * 11 * (1 - r / 10)])
  }
  return out
}

/** Where the cloud sits: right two thirds on desktop, the top of the screen on a phone. */
export const heroPlacement = (phone: boolean) =>
  phone
    ? { scale: 0.42, rotation: [0.9, 0, -0.75] as const, position: [0, 2.4, 0] as const }
    : { scale: 0.95, rotation: [0.45, 0, -0.35] as const, position: [3.6, 0.2, 0] as const }
