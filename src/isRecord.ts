/** Whether a value is an object whose fields can be read: not null, and not an array. For checking what comes back from storage or a server. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
