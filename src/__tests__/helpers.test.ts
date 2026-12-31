import { applyMiddleware, legacy_createStore as createStore, type Middleware } from 'redux'

import { clamp, commaString, errorMiddleware, isRecord } from '../index'

describe('clamp', () => {
  it('holds a value between two others', () => {
    expect([-5, 0, 3, 10, 12].map((value) => clamp(value, 0, 10))).toEqual([0, 0, 3, 10, 10])
  })

  it('gives max when min is over it', () => {
    expect(clamp(5, 8, 2)).toBe(2)
  })
})

describe('commaString', () => {
  it.each([
    [0, '0'],
    [999, '999'],
    [1000, '1,000'],
    [1234567, '1,234,567'],
    [-123456, '-123,456'],
    [-1234567, '-1,234,567'],
    [NaN, 'NaN'],
    [Infinity, 'Infinity']
  ])('groups %p as %p', (value, text) => {
    expect(commaString(value)).toBe(text)
  })

  it.each([
    [1234.5678, '1,234.5678'],
    [0.123456, '0.123456'],
    [-9876543.21, '-9,876,543.21']
  ])('leaves the decimals of %p alone: %p', (value, text) => {
    expect(commaString(value)).toBe(text)
  })
})

describe('isRecord', () => {
  it('takes objects, and nothing else', () => {
    expect([{}, { a: 1 }, Object.create(null)].every(isRecord)).toBe(true)
    expect([null, undefined, [], [{}], 'text', 3, true, () => {}].some(isRecord)).toBe(false)
  })
})

describe('errorMiddleware', () => {
  // Assigned to the real type, so the type check holds it to Redux's
  const middleware: Middleware = errorMiddleware
  const reducer = jest.fn((state: string[] = [], action: { type: string }) => (action.type.startsWith('app/') ? [...state, action.type] : state))
  const store = createStore(reducer, applyMiddleware(middleware))

  it('passes an action on, with no error or an empty one', () => {
    store.dispatch({ type: 'app/loaded' })
    store.dispatch({ type: 'app/saved', error: undefined } as { type: string })
    expect(store.getState()).toEqual(['app/loaded', 'app/saved'])
  })

  it('keeps an action with an error from the reducers, and still returns it', () => {
    reducer.mockClear()
    const failed = { type: 'app/rejected', error: { message: 'Network request failed' } }
    expect(store.dispatch(failed)).toBe(failed)
    expect(reducer).not.toHaveBeenCalled()
  })
})
