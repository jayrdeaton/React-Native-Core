import { act, renderHook } from '@testing-library/react'

import { useSettledLayout } from '../useSettledLayout'

const layout = (width: number, height: number) => ({ nativeEvent: { layout: { x: 0, y: 0, width, height } } }) as never

describe('useSettledLayout (native)', () => {
  it('starts with no size and takes it from onLayout', () => {
    const { result } = renderHook(() => useSettledLayout())
    expect(result.current.size).toBeNull()

    act(() => result.current.onLayout(layout(320, 480)))
    expect(result.current.size).toEqual({ width: 320, height: 480 })

    act(() => result.current.onLayout(layout(480, 320)))
    expect(result.current.size).toEqual({ width: 480, height: 320 })
  })

  it('ignores a layout with no width or no height, keeping the last size', () => {
    const { result } = renderHook(() => useSettledLayout())
    act(() => result.current.onLayout(layout(0, 50)))
    act(() => result.current.onLayout(layout(200, 0)))
    expect(result.current.size).toBeNull()

    act(() => result.current.onLayout(layout(200, 50)))
    act(() => result.current.onLayout(layout(0, 0)))
    expect(result.current.size).toEqual({ width: 200, height: 50 })
  })

  it('keeps the same size object when a layout repeats it', () => {
    const { result } = renderHook(() => useSettledLayout())
    act(() => result.current.onLayout(layout(200, 50)))
    const first = result.current.size
    act(() => result.current.onLayout(layout(200, 50)))
    expect(result.current.size).toBe(first)
  })

  it('never measures the node itself', () => {
    const frame = jest.spyOn(window, 'requestAnimationFrame')
    renderHook(() => useSettledLayout())
    expect(frame).not.toHaveBeenCalled()
    frame.mockRestore()
  })
})
