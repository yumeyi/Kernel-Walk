import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { LIMITS, MODES, simulate, type Action } from './engine';

describe('cow-log-structured-fs: the conventions match the engine', () => {
  it('the action log is capped at 40 steps in both modes', () => {
    quoted('fs-implementation/cow-log-structured-fs/conventions.en.mdx', '40 steps');
    expect(LIMITS.maxActions).toBe(40);
    const writes = (n: number): Action[] =>
      Array.from({ length: n }, () => ({ kind: 'write', target: 'a1' }));
    for (const mode of MODES) {
      const at40 = simulate(writes(40), mode).length;
      expect(simulate(writes(45), mode).length, mode).toBe(at40);
      expect(simulate(writes(39), mode).length, mode).toBeLessThan(at40);
    }
  });
});
