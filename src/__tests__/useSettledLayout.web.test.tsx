import { act, render, screen } from '@testing-library/react'
import type { Ref } from 'react'

import type { UseSettledLayoutOptions, UseSettledLayoutResult } from '../settledLayout'
import { useSettledLayout } from '../useSettledLayout.web'

let current: UseSettledLayoutResult<never>

// A node that holds the hook's ref and writes out the size it has.
function Probe(options: UseSettledLayoutOptions) {
  current = useSettledLayout<never>(options)
  const { ref, size } = current
  return (
    <div ref={ref as unknown as Ref<HTMLDivElement>} data-testid='probe'>
      {size ? `${size.width}x${size.height}` : 'none'}
    </div>
  )
}

const shown = () => screen.getByTestId('probe').textContent
const layout = (width: number, height: number) => act(() => current.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } } as never))

// The node's layout size as the browser has it (jsdom lays nothing out, so it's always 0 there).
const sizeNode = (width: number, height: number) => {
  const node = screen.getByTestId('probe')
  Object.defineProperty(node, 'offsetWidth', { configurable: true, value: width })
  Object.defineProperty(node, 'offsetHeight', { configurable: true, value: height })
}

// Animation frames run only when a test says so.
let frames: Map<number, FrameRequestCallback>
let nextFrameId: number
const frame = () =>
  act(() => {
    const due = [...frames.values()]
    frames.clear()
    for (const callback of due) callback(0)
  })

const onResize = jest.fn()

beforeEach(() => {
  frames = new Map()
  nextFrameId = 1
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(nextFrameId, callback)
    return nextFrameId++
  })
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    if (id != null) frames.delete(id)
  })
  onResize.mockClear()
  window.addEventListener('resize', onResize)
})
afterEach(() => {
  window.removeEventListener('resize', onResize)
  jest.restoreAllMocks()
})

describe('useSettledLayout (web)', () => {
  it('takes its size from onLayout, ignoring a layout with no width or no height', () => {
    render(<Probe />)
    layout(0, 50)
    layout(200, 0)
    expect(shown()).toBe('none')
    layout(200, 50)
    expect(shown()).toBe('200x50')
    layout(300, 60)
    expect(shown()).toBe('300x60')
  })

  it('measures the node two frames after mount when no layout has arrived', () => {
    render(<Probe />)
    sizeNode(300, 60)
    frame()
    expect(shown()).toBe('none')
    frame()
    expect(shown()).toBe('300x60')
  })

  it("measures the node's layout size, not the box a turned frame gives it", () => {
    render(<Probe />)
    sizeNode(300, 60)
    screen.getByTestId('probe').getBoundingClientRect = () => ({ width: 60, height: 300 }) as DOMRect
    frame()
    frame()
    expect(shown()).toBe('300x60')
  })

  it('leaves a size that arrived by onLayout alone, and stops waiting for the frames', () => {
    render(<Probe />)
    sizeNode(999, 999)
    layout(200, 50)
    expect(frames.size).toBe(0)
    frame()
    frame()
    expect(shown()).toBe('200x50')
    expect(onResize).not.toHaveBeenCalled()
  })

  it('still takes a layout that arrives after the node was measured', () => {
    render(<Probe />)
    sizeNode(300, 60)
    frame()
    frame()
    layout(320, 64)
    expect(shown()).toBe('320x64')
  })

  it('stays without a size when the node has none either, until a layout arrives', () => {
    render(<Probe />)
    sizeNode(300, 0)
    frame()
    frame()
    expect(shown()).toBe('none')
    layout(300, 60)
    expect(shown()).toBe('300x60')
  })

  it('sends one resize event with the measure, for a Skia canvas that has its size and has not painted', () => {
    render(<Probe />)
    sizeNode(300, 60)
    frame()
    expect(onResize).not.toHaveBeenCalled()
    frame()
    frame()
    expect(onResize).toHaveBeenCalledTimes(1)
  })

  it('sends no resize event with resizeEvent off, and still measures', () => {
    render(<Probe resizeEvent={false} />)
    sizeNode(300, 60)
    frame()
    frame()
    expect(shown()).toBe('300x60')
    expect(onResize).not.toHaveBeenCalled()
  })

  it('cancels its frames when unmounted first', () => {
    const { unmount } = render(<Probe />)
    frame()
    unmount()
    expect(frames.size).toBe(0)
  })
})
