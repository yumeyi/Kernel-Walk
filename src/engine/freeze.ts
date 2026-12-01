/**
 * Recursively freezes plain objects and arrays so a trace step can never be mutated by a later step
 * or by a view. Already-frozen subtrees are skipped, which keeps structural sharing cheap.
 */
export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object' || Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const v of Object.values(value as object)) deepFreeze(v);
  return value;
}
