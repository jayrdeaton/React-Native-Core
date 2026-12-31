import { renderHook } from '@testing-library/react'

import * as ReactNative from '../__mocks__/react-native'
import { useBackButton } from '../useBackButton'

const { BackHandler } = ReactNative

describe('useBackButton (native)', () => {
  it('handles back while mounted, whatever the handler returns but false', () => {
    const onBack = jest.fn()
    const { unmount } = renderHook(() => useBackButton(onBack))
    expect(BackHandler.press()).toBe(true)
    expect(onBack).toHaveBeenCalledTimes(1)

    unmount()
    expect(BackHandler.press()).toBe(false)
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('leaves a press to whatever is behind when the handler returns false', () => {
    const behind = jest.fn()
    renderHook(() => useBackButton(behind))
    const { unmount } = renderHook(() => useBackButton(() => false))
    expect(BackHandler.press()).toBe(true)
    expect(behind).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('listens only while active', () => {
    const onBack = jest.fn()
    const { rerender, unmount } = renderHook(({ active }) => useBackButton(onBack, { active }), { initialProps: { active: false } })
    expect(BackHandler.press()).toBe(false)
    rerender({ active: true })
    expect(BackHandler.press()).toBe(true)
    rerender({ active: false })
    expect(BackHandler.press()).toBe(false)
    expect(onBack).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('calls the latest handler without moving in front of what opened after it', () => {
    const calls: string[] = []
    const behind = renderHook(({ name }) => useBackButton(() => void calls.push(name)), { initialProps: { name: 'screen' } })
    const front = renderHook(() => useBackButton(() => void calls.push('dialog')))

    behind.rerender({ name: 'screen again' })
    BackHandler.press()
    front.unmount()
    BackHandler.press()
    expect(calls).toEqual(['dialog', 'screen again'])
    behind.unmount()
  })
})
