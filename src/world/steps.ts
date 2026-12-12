// The departments' steps. Adapted from VIC ENP `src/world/steps.ts`: shared by the world, the scroll engine and the
// staged act, so the cut on screen and the formation behind it never disagree.

/** Departments: the door (intro), six hard cuts, the exit, in screens of scroll each. */
export const DEPT_STEPS = [0.55, 0.7, 0.7, 0.7, 0.7, 0.7, 0.7, 0.45]

export const total = (w: number[]) => w.reduce((a, b) => a + b, 0)

/** The step holding progress p (0..1 over the whole run) and how far into it p is. */
export function stepAt(w: number[], p: number) {
  const T = total(w)
  let acc = 0
  for (let i = 0; i < w.length; i++) {
    const next = acc + w[i] / T
    if (p < next || i === w.length - 1) return { i, t: Math.min(1, Math.max(0, (p - acc) / (next - acc))) }
    acc = next
  }
  return { i: w.length - 1, t: 1 }
}

/** The progress at the middle of step i: where the pickers jump to. */
export function stepMiddle(w: number[], i: number) {
  return (total(w.slice(0, i)) + w[i] / 2) / total(w)
}
