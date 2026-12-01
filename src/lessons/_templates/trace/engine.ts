import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export interface Input {
  values: number[];
}

export interface State {
  index: number;
  sum: number;
}

/** Pure and deterministic: same input → same trace. */
export function simulate(input: Input): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [
    { state: { index: -1, sum: 0 }, narration: { key: 'step.start' }, marks: ['init'] },
  ];
  let sum = 0;
  input.values.forEach((v, index) => {
    sum += v;
    steps.push({
      state: { index, sum },
      narration: { key: 'step.add', params: { v, sum } },
      marks: ['add'],
    });
  });
  return steps;
}
