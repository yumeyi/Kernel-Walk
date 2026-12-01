import type { Trace } from '@/engine/trace';

/**
 * "What did this step change?" Views compare the shown step with the step before it (taken from
 * the trace, so it is deterministic and correct after scrubbing back) and outline the values that
 * differ with `delta(changed)`. An outline keeps every text color's contrast, unlike a tint.
 */
export function delta(changed: boolean): string {
  return changed ? 'delta' : '';
}

/** State of the step before `index` (undefined on the first step, where nothing has changed yet). */
export function prevState<S>(trace: Trace<S, string, string>, index: number): S | undefined {
  return index > 0 ? trace[index - 1]?.state : undefined;
}

/** True when there is a previous step and `pick` differs between it and the current one. */
export function changed<S>(prev: S | undefined, cur: S, pick: (s: S) => unknown): boolean {
  return prev !== undefined && !Object.is(pick(prev), pick(cur));
}
