import type { Narration, Step, Trace } from './trace';

export interface ActionTransition<S, K extends string = string, M extends string = string> {
  state: S;
  narration: Narration<K>;
  marks?: readonly M[];
}

/**
 * Pure builder for interactive / event-driven simulators (e.g. manual thread interleaving in
 * race-condition / Peterson, malloc/free sequences, Banker's requests, ln/rm operations).
 *
 * Instead of mutating simulator state inside React views, store the user's actions as an
 * appendable `Action[]` array and reduce it into a standard `Trace<S, K, M>` so scrubbing,
 * undo, presets (just preset `Action[]`), and unit testing all work identically to batch sims.
 */
export function buildActionTrace<S, A, K extends string = string, M extends string = string>(
  initial: ActionTransition<S, K, M>,
  actions: readonly A[],
  reduce: (state: S, action: A, index: number) => ActionTransition<S, K, M>,
): Trace<S, K, M> {
  const steps: Step<S, K, M>[] = [
    { state: initial.state, narration: initial.narration, marks: initial.marks },
  ];
  let current = initial.state;
  for (let i = 0; i < actions.length; i++) {
    const next = reduce(current, actions[i]!, i);
    current = next.state;
    steps.push({ state: next.state, narration: next.narration, marks: next.marks });
  }
  return steps;
}
