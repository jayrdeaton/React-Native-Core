import { renderHook } from '@testing-library/react'

import { BackHandler } from '../__mocks__/react-native'
import { useBackButton } from '../useBackButton.web'

describe('useBackButton.web', () => {
  it('never touches BackHandler, which logs an error on the web, and never calls the handler', () => {
    const onBack = jest.fn()
    renderHook(() => useBackButton(onBack, { active: true }))
    expect(BackHandler.addEventListener).not.toHaveBeenCalled()
    expect(onBack).not.toHaveBeenCalled()
  })
})
