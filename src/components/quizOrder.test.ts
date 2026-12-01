import { describe, expect, it } from 'vitest';
import { optionOrder } from './quizOrder';

describe('optionOrder', () => {
  it('is a deterministic permutation', () => {
    const a = optionOrder('What is a TLB?', 4);
    expect(a).toEqual(optionOrder('What is a TLB?', 4));
    expect([...a].sort()).toEqual([0, 1, 2, 3]);
  });
  it('spreads the original first option across positions', () => {
    const pos = new Set<number>();
    for (let i = 0; i < 60; i++) pos.add(optionOrder(`question ${i}`, 4).indexOf(0));
    expect(pos.size).toBe(4);
  });
});
