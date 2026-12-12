/**
 * The world store. Adapted from VIC ENP `src/world/store.ts`: a plain mutable object written by the scroll engine
 * (scroll/smooth.ts), the pointer and the staged acts, read every frame by the canvas. No React state, so nothing
 * re-renders per frame. Kept free of imports so every chunk can reach it.
 */
export const world = {
  /** debug handle for verification runs (read only) */
  /** The act holding the viewport and its progress 0..1 across its own scroll range. */
  act: 'top',
  progress: 0,
  /** The hero's hand-over, 0..1 across its first 0.8 screen of scroll. */
  hero: 0,
  /** The pointer in NDC (-1..1, y up). `on` while a mouse is over the page or a finger is held down. */
  pointer: { x: 0, y: 0, on: false },
  /** An opaque act covers the whole screen (the light act, the footer): the render loop idles. */
  covered: false,
  /** A page asked for a still background (the events page): the world holds its last frame. */
  frozen: false,
  /** performance.now() of a tap (phones) and where, in NDC, for its ripple; -1 when none. */
  tap: -1,
  tapAt: { x: 0, y: 0 },
  /** performance.now() of a confirmed subscription or registration: the ring of light through the field. */
  wave: -1,
  /** performance.now() of a tap on a department: its formation pulses. */
  pulse: -1,
  /** The Spotlight act's poster frame as laid out, in screen px, for the points to resolve into. */
  photo: null as null | { cx: number; cy: number; w: number; h: number },
  /** The poster the Spotlight act shows. */
  photoSrc: '',
  /** The world has drawn its first frame and the logo has gathered. */
  lit: false,
  /** Scrolls the page to y through Lenis when it runs, natively otherwise. */
  go: null as null | ((y: number) => void),
  /** Called after every scroll update, for the staged acts that follow the same numbers. */
  listeners: new Set<() => void>(),
}

export const notify = () => world.listeners.forEach((f) => f())

if (import.meta.env.DEV) (window as unknown as { __world: typeof world }).__world = world
