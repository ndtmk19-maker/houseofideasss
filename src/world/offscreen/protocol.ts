
/** formations.ts PhotoSample, restated so the phone's host chunk imports nothing from the world. */
export type PhotoSample = { cols: number; rows: number; rgba: Uint8ClampedArray }

// Messages between the main thread and the mobile world worker (engine.worker.ts). Times in `State` are on the main
// thread's clock; the worker converts them with the two time origins.

export type State = {
  act: string
  progress: number
  hero: number
  covered: boolean
  frozen: boolean
  hidden: boolean
  pointer: { x: number; y: number; on: boolean }
  tap: number
  tapAt: { x: number; y: number }
  wave: number
  pulse: number
  photo: null | { cx: number; cy: number; w: number; h: number }
  photoSrc: string
}

export type ToWorker =
  | { type: 'init'; canvas: OffscreenCanvas; w: number; h: number; deviceDpr: number; rung: number; origin: number; state: State }
  | { type: 'resize'; w: number; h: number; deviceDpr: number }
  | { type: 'state'; state: State }
  | { type: 'glyph'; key: string; gen: number; k: number; pixels: Uint8ClampedArray }
  | { type: 'photo'; sample: PhotoSample }

export type FromWorker =
  | { type: 'ready' }
  | { type: 'lit' }
  | { type: 'lost' }
  | { type: 'unsupported' }
  | { type: 'error'; message: string }
  | { type: 'gather'; g: string; state: 'on' | 'done' }
  | { type: 'glyph'; key: string; k: number; gen: number; svg: string; size: number }
  | { type: 'photo'; src: string; points: number }
