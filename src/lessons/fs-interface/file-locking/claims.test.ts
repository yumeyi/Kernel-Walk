import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { LIMITS, simulate, type Action } from './engine';
import { PRESETS } from './presets';

describe('file-locking: the Try this step and the conventions match the engine', () => {
  it('the third step is B’s read of A’s locked file: ignored when advisory, refused when mandatory', () => {
    quoted('fs-interface/file-locking/content.zh-TW.mdx', '第三步');
    const third = (id: string) => {
      const p = PRESETS.find((x) => x.id === id)!;
      return simulate(p.actions, p.mode)[2]!.narration;
    };
    expect(third('uncooperative')).toEqual({
      key: 'step.readIgnored',
      params: { p: 'B', who: ['A'] },
    });
    expect(third('mandatory')).toEqual({ key: 'step.readDenied', params: { p: 'B', who: ['A'] } });
  });

  it('the action log is capped at 40 steps in both modes', () => {
    quoted('fs-interface/file-locking/conventions.en.mdx', '40 steps');
    expect(LIMITS.maxActions).toBe(40);
    const reads = (n: number): Action[] =>
      Array.from({ length: n }, (): Action => ({ kind: 'read', proc: 0 }));
    for (const mode of ['advisory', 'mandatory'] as const) {
      const at40 = simulate(reads(40), mode).length;
      expect(simulate(reads(45), mode).length, mode).toBe(at40);
      expect(simulate(reads(39), mode).length, mode).toBeLessThan(at40);
    }
  });
});
