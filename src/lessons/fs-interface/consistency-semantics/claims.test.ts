import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { LIMITS, MODES, simulate, type Action } from './engine';

describe('consistency-semantics: the conventions match the engine', () => {
  it('the action log is capped at 40 steps in every mode', () => {
    quoted('fs-interface/consistency-semantics/conventions.en.mdx', '40 steps');
    expect(LIMITS.maxActions).toBe(40);
    const reads = (n: number): Action[] => [
      { kind: 'open', user: 'A' },
      ...Array.from({ length: n - 1 }, (): Action => ({ kind: 'read', user: 'A' })),
    ];
    for (const mode of MODES) {
      const at40 = simulate(reads(40), mode).length;
      expect(simulate(reads(45), mode).length, mode).toBe(at40);
      expect(simulate(reads(39), mode).length, mode).toBeLessThan(at40);
    }
  });
});
