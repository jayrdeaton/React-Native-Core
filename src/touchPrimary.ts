// Whether this native device is touch-first. A phone or tablet always is. The one exception is an iOS app running on a Mac, a computer with a
// keyboard and mouse, which only native code can tell from an iPad. This package has none, so whatever does (a game's `@tastic/input`, as it
// loads) says so through setTouchPrimaryDevice. The web finds out for itself: see useIsTouchPrimaryDevice.web.ts.
let touchPrimary = true
const listeners = new Set<() => void>()

/**
 * Says whether this native device is touch-first, for `useIsTouchPrimaryDevice`. For a package with native code that can tell a Mac running the
 * iOS app from an iPad. Every component reading the hook follows it, whenever it's called. Nothing on the web reads it.
 */
export function setTouchPrimaryDevice(isTouchPrimary: boolean): void {
  if (touchPrimary === isTouchPrimary) return
  touchPrimary = isTouchPrimary
  listeners.forEach((listener) => listener())
}

export const getTouchPrimaryDevice = (): boolean => touchPrimary

export function subscribeTouchPrimaryDevice(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
