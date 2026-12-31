import { type ComponentRef, useEffect, useRef } from 'react'
import type { View } from 'react-native'

import { useLayoutSize, type UseSettledLayoutOptions, type UseSettledLayoutResult } from './settledLayout'

// A container's own onLayout can simply never fire on the very first mount through Expo Router on the web: the race useSettledWindowDimensions
// fixes for the whole window, for one measured container instead. Games hit it as a Skia canvas stuck at the size it started with, until
// something unrelated forced a relayout.
//
// So if no size has arrived two animation frames after mount, the node is measured directly: offsetWidth and offsetHeight, its layout size and
// what react-native-web's own onLayout reports. Not getBoundingClientRect: an ancestor's transform changes that, so a view inside a turned or
// scaled frame would get the turned box. A layout that arrives first wins and cancels it; one that arrives later replaces it.
export function useSettledLayout<T extends ComponentRef<typeof View> = ComponentRef<typeof View>>({ resizeEvent = true }: UseSettledLayoutOptions = {}): UseSettledLayoutResult<T> {
  const ref = useRef<T>(null)
  const { onLayout, setSize, size } = useLayoutSize()

  const measured = size !== null
  useEffect(() => {
    if (measured) return
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        const node = ref.current as unknown as HTMLElement | null
        const width = node?.offsetWidth ?? 0
        const height = node?.offsetHeight ?? 0
        if (width > 0 && height > 0) setSize((prev) => prev ?? { width, height })
        // See useSettledWindowDimensions.web.ts: the event itself, with no change of size, is what gets a Skia canvas to paint.
        if (resizeEvent) window.dispatchEvent(new Event('resize'))
      })
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [measured, resizeEvent, setSize])

  return { onLayout, ref, size }
}
