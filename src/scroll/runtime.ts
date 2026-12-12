import { useSyncExternalStore } from 'react'
import { IS_MOBILE } from '../lib/device'
import { world } from '../world/store'

type ScrollDriver = {
  startScroll: () => () => void
  refresh: () => void
  scrollToTarget: (target: string | HTMLElement | number, immediate?: boolean) => void
  stopScroll: (stop: boolean) => void
}

let activeDriver: ScrollDriver | null = null
let pendingStop: boolean | null = null
let driverPromise: Promise<ScrollDriver> | null = null

function loadDriver(): Promise<ScrollDriver> {
  if (!driverPromise) {
    driverPromise = IS_MOBILE ? import('./smooth.mobile') : import('./smooth')
  }
  return driverPromise
}

// Kick off desktop scroll driver download immediately in parallel so desktop pays zero extra startup wait.
if (typeof window !== 'undefined' && !IS_MOBILE) {
  void loadDriver()
}

export function startScroll() {
  let dead = false
  let cleanup = () => {}
  void loadDriver().then((driver) => {
    if (dead) return
    activeDriver = driver
    cleanup = driver.startScroll()
    if (pendingStop !== null) {
      driver.stopScroll(pendingStop)
      pendingStop = null
    }
  })
  return () => {
    dead = true
    cleanup()
    activeDriver = null
  }
}

export function refresh() {
  activeDriver?.refresh()
}

export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  if (activeDriver) {
    activeDriver.scrollToTarget(target, immediate)
    return
  }
  if (typeof target === 'number') {
    scrollTo({ top: target })
  } else {
    const el = typeof target === 'string' ? document.querySelector(target) : target
    el?.scrollIntoView()
  }
}

export function stopScroll(stop: boolean) {
  if (activeDriver) {
    activeDriver.stopScroll(stop)
  } else {
    pendingStop = stop
  }
}

const subscribe = (cb: () => void) => (world.listeners.add(cb), () => void world.listeners.delete(cb))

/** The act on screen, for the chrome and the rail (re-renders only when it changes). */
export const useAct = () => useSyncExternalStore(subscribe, () => world.act, () => 'top')

/** A value derived from the store, re-rendering only when the value changes. */
export function useWorld<T>(read: () => T) {
  return useSyncExternalStore(subscribe, read, read)
}
