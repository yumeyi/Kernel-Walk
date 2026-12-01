import { expect, it } from 'vitest';
import { simulate } from './engine';

it('produces one step per value plus the initial step', () => {
  const trace = simulate({ values: [1, 2, 3] });
  expect(trace).toHaveLength(4);
  expect(trace[3]!.state.sum).toBe(6);
});
