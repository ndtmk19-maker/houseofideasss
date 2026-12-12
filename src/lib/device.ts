/**
 * Reliable device classification evaluated once before first mount, matching the WebGL tier heuristic
 * (`(max-width: 767px), (pointer: coarse)`) so mobile optimization and tier-1 rendering always agree.
 */
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof matchMedia !== 'function') return false
  return matchMedia('(max-width: 767px), (pointer: coarse)').matches
}

export const IS_MOBILE = isMobileDevice()
