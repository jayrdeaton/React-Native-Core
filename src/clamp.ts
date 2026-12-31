/** `value`, held between `min` and `max`. Runs in a worklet too. When `min` is over `max`, `max` wins. */
export function clamp(value: number, min: number, max: number): number {
  'worklet'
  return Math.min(Math.max(value, min), max)
}
