import { act, renderHook } from '@testing-library/react'

import { setTouchPrimaryDevice } from '../touchPrimary'
import { useIsTouchPrimaryDevice } from '../useIsTouchPrimaryDevice'

describe('useIsTouchPrimaryDevice (native)', () => {
  afterEach(() => {
    act(() => setTouchPrimaryDevice(true))
  })

  it('is touch-primary on a phone or tablet, where nothing says otherwise', () => {
    expect(renderHook(() => useIsTouchPrimaryDevice()).result.current).toBe(true)
  })

  it('is a computer once a package with native code has said so (an iOS app on a Mac)', () => {
    setTouchPrimaryDevice(false)
    expect(renderHook(() => useIsTouchPrimaryDevice()).result.current).toBe(false)
  })

  it('follows an answer that comes after it was first read, rendering again only when it changes', () => {
    let renders = 0
    const { result, unmount } = renderHook(() => {
      renders++
      return useIsTouchPrimaryDevice()
    })
    act(() => setTouchPrimaryDevice(true))
    expect(renders).toBe(1)

    act(() => setTouchPrimaryDevice(false))
    expect(result.current).toBe(false)

    unmount()
    const seen = renders
    act(() => setTouchPrimaryDevice(true))
    expect(renders).toBe(seen)
  })
})
