import { useSyncExternalStore } from 'react'

import { getTouchPrimaryDevice, subscribeTouchPrimaryDevice } from './touchPrimary'

// A phone or tablet is always touch: true. False only in an iOS app on a Mac, once a package with native code has said so (touchPrimary.ts).
// See useIsTouchPrimaryDevice.web.ts for the capability detection this stands in for.
export function useIsTouchPrimaryDevice(): boolean {
  return useSyncExternalStore(subscribeTouchPrimaryDevice, getTouchPrimaryDevice, getTouchPrimaryDevice)
}
