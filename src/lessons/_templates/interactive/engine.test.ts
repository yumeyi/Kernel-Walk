import { expect, it } from 'vitest';
import { LIMITS, simulate, type Action } from './engine';

it('reduces an action sequence into a replayable trace and respects LIMITS', () => {
  const trace = simulate([{ kind: 'inc' }, { kind: 'inc' }, { kind: 'dec' }]);
  expect(trace).toHaveLength(4);
  expect(trace.at(-1)!.state.counter).toBe(1);

  const huge: Action[] = Array.from({ length: LIMITS.maxActions + 10 }, () => ({ kind: 'inc' }));
  expect(simulate(huge)).toHaveLength(LIMITS.maxActions + 1);
});
