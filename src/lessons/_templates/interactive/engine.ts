import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/** User-triggered operations (e.g. step thread A/B, malloc/free, request resource). */
export type Action = { kind: 'inc' } | { kind: 'dec' };

export interface State {
  counter: number;
  lastAction: Action['kind'] | null;
}

export const LIMITS = { maxActions: 32 } as const;

/**
 * Pure reducer over an appendable action log.
 * Keeping actions as data preserves deterministic playback, scrubbing, undo and presets.
 */
export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  const bounded = actions.slice(0, LIMITS.maxActions);
  return buildActionTrace<State, Action, StringKey>(
    { state: { counter: 0, lastAction: null }, narration: { key: 'step.init' }, marks: ['init'] },
    bounded,
    (state, action) => {
      const counter = action.kind === 'inc' ? state.counter + 1 : state.counter - 1;
      return {
        state: { counter, lastAction: action.kind },
        narration: {
          key: action.kind === 'inc' ? 'step.inc' : 'step.dec',
          params: { v: counter },
        },
        marks: [action.kind],
      };
    },
  );
}
