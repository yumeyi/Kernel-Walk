import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { inCS, simulate, type ProcId } from './engine';

const alternate = (n: number) => Array.from({ length: n }, (_, i) => ({ proc: (i % 2) as ProcId }));

describe('software-mutual-exclusion: the Try this numbers match the engine', () => {
  it('Flag-then-wait: both flags are up at step 2 and the banner reports the deadlock', () => {
    quoted('synchronization/software-mutual-exclusion/content.en.mdx', 'step 2');
    quoted('synchronization/software-mutual-exclusion/content.zh-TW.mdx', '第 2 步');
    const t = simulate(alternate(4), 'flag-first');
    expect(t[1]!.state.stuck).toBe(false);
    expect(t[2]!.state.vars).toMatchObject({ flag0: 1, flag1: 1 });
    expect(t[2]!.state.stuck).toBe(true);
  });

  it('Peterson, six alternating steps: flags up at 2, both wrote turn by 4, the last two decide', () => {
    quoted('synchronization/software-mutual-exclusion/content.en.mdx', 'six steps');
    quoted('synchronization/software-mutual-exclusion/content.en.mdx', 'step 4');
    quoted('synchronization/software-mutual-exclusion/content.en.mdx', 'two steps');
    quoted('synchronization/software-mutual-exclusion/content.zh-TW.mdx', '走六步');
    quoted('synchronization/software-mutual-exclusion/content.zh-TW.mdx', '第 4 步');
    quoted('synchronization/software-mutual-exclusion/content.zh-TW.mdx', '後兩步');
    const t = simulate(alternate(6), 'peterson');
    expect(t).toHaveLength(7); // the initial state and six steps
    expect(t[1]!.state.vars.flag1).toBe(0);
    expect(t[2]!.state.vars).toMatchObject({ flag0: 1, flag1: 1 });
    // P0 writes turn in step 3, P1 in step 4 (it gives the turn back to P0)
    expect(t[3]!.state.vars.turn).toBe(1);
    expect(t[4]!.state.vars.turn).toBe(0);
    expect([inCS(t[4]!.state, 0), inCS(t[4]!.state, 1)]).toEqual([false, false]);
    // the last two steps: P0 may enter, P1 keeps waiting
    expect(inCS(t[6]!.state, 0)).toBe(true);
    expect(inCS(t[6]!.state, 1)).toBe(false);
  });
});
