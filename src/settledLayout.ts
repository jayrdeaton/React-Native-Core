import { type RefObject, useCallback, useState } from 'react'
import type { LayoutChangeEvent } from 'react-native'

// What useSettledLayout.ts and useSettledLayout.web.ts share. In a file of its own since './useSettledLayout' is the .web file itself on the web.

export type SettledLayoutSize = { width: number; height: number }

export type UseSettledLayoutOptions = {
  /**
   * Web only: send the window a `resize` event when no layout has arrived two animation frames after mount. A `@shopify/react-native-skia` web
   * `<Canvas>` can have the right size and still never paint its first frame without one. Turn it off for a view that holds no canvas. Default true.
   */
  resizeEvent?: boolean
}

export type UseSettledLayoutResult<T> = {
  onLayout: (event: LayoutChangeEvent) => void
  ref: RefObject<T | null>
  size: SettledLayoutSize | null
}

// The size from onLayout. A layout without a width or a height isn't one yet (or its screen is hidden): it's ignored, and the last size stands.
export function useLayoutSize() {
  const [size, setSize] = useState<SettledLayoutSize | null>(null)
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout
    if (width > 0 && height > 0) setSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }))
  }, [])
  return { onLayout, setSize, size }
}
