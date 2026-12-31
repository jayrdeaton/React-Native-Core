import { isRecord } from './isRecord'

/**
 * Redux middleware that keeps an action carrying an `error` from the reducers: Redux Toolkit's rejected thunks, or anything else dispatched with
 * one. `dispatch` still returns the action, so its caller can read the error.
 */
export const errorMiddleware =
  () =>
  (next: (action: unknown) => unknown) =>
  (action: unknown): unknown =>
    isRecord(action) && action.error ? action : next(action)
