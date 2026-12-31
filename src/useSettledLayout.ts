import { type ComponentRef, useRef } from 'react'
import type { View } from 'react-native'

import { useLayoutSize, type UseSettledLayoutOptions, type UseSettledLayoutResult } from './settledLayout'

// Native's onLayout is reliable: it always fires with the real size before the first paint that matters, so this is onLayout alone. See
// useSettledLayout.web.ts for the fallback this hook exists to provide there.
export function useSettledLayout<T extends ComponentRef<typeof View> = ComponentRef<typeof View>>(_options?: UseSettledLayoutOptions): UseSettledLayoutResult<T> {
  const ref = useRef<T>(null)
  const { onLayout, size } = useLayoutSize()
  return { onLayout, ref, size }
}
