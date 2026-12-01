import { expect, it } from 'vitest';
import { createRng } from './rng';

it('is deterministic per seed and stays in range', () => {
  const a = createRng(42);
  const b = createRng(42);
  const xs = Array.from({ length: 50 }, () => a.int(3, 7));
  expect(xs).toEqual(Array.from({ length: 50 }, () => b.int(3, 7)));
  expect(xs.every((x) => x >= 3 && x <= 7)).toBe(true);
  expect(new Set(xs).size).toBeGreaterThan(1);
});
