// Device tiers. Ported from VIC ENP `src/world/tier.ts`: decided before first paint from cheap signals only (no WebGL
// probe, which would open a second context). A lost context later drops the page to tier 0.

export type Tier = 0 | 1 | 2

type Nav = Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number; hardwareConcurrency?: number }

/** `?tier=0|1|2` forces a tier, for checks on real phones. */
export function forcedTier(search: string): Tier | null {
  const v = new URLSearchParams(search).get('tier')
  return v === '0' || v === '1' || v === '2' ? (Number(v) as Tier) : null
}

function hasWebGL() {
  try {
    return typeof WebGL2RenderingContext !== 'undefined' || typeof WebGLRenderingContext !== 'undefined'
  } catch {
    return false
  }
}

export function detectTier(): Tier {
  const forced = forcedTier(location.search)
  if (forced !== null) return forced
  const nav = navigator as Nav
  if (!hasWebGL()) return 0
  const iPhone = /iPhone|iPod/i.test(nav.userAgent)
  const phone =
    iPhone ||
    matchMedia('(max-width: 767px)').matches ||
    (matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const saveData = !!nav.connection?.saveData
  const slowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g'
  if (iPhone) {
    if (reduced || saveData || slowNet) return 1
    const shortEdge = Math.min(screen.width, screen.height)
    const highCpu = nav.hardwareConcurrency === undefined || nav.hardwareConcurrency >= 4
    // iPhone 12/13/14/15/16+ (3x Super Retina OLED, >= 390pt) get tier 2; older/LCD/compact iPhones get tier 1.
    return devicePixelRatio >= 3 && shortEdge >= 390 && highCpu ? 2 : 1
  }
  if (phone) {
    const weakPhoneMem = nav.deviceMemory !== undefined && nav.deviceMemory <= 4
    const weakPhoneCpu = nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency < 6
    if (reduced || saveData || weakPhoneMem || weakPhoneCpu || slowNet) return 0
    return 1
  }
  const lowMem = nav.deviceMemory !== undefined && nav.deviceMemory <= 2
  const lowCpu = nav.hardwareConcurrency !== undefined && nav.hardwareConcurrency <= 2
  if (reduced || saveData || lowMem || lowCpu) return 1
  return 2
}

/** Point counts per act on each budget: the hero and close, the department cuts, the photo peak. */
export const BUDGET = {
  2: { hero: 9000, cuts: 14000, peak: 20000 },
  1: { hero: 5000, cuts: 8000, peak: 11000 },
} as const
export type Budget = { hero: number; cuts: number; peak: number }

/** What the world draws: a budget and the pixel-ratio cap. PerformanceMonitor walks it down, never back up past a fall. */
export const LADDER = [
  { budget: 2, dpr: 2 },
  { budget: 2, dpr: 1.5 },
  { budget: 1, dpr: 1.5 },
  { budget: 1, dpr: 1 },
] as const

export const startRung = (tier: Tier) => (tier === 2 ? 0 : 2)

export function nextRung(rung: number, move: 'up' | 'down', fell: boolean) {
  if (move === 'down') return Math.min(LADDER.length - 1, rung + 1)
  return fell ? rung : Math.max(0, rung - 1)
}
