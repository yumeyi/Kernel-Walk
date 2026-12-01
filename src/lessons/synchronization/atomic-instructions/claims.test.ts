import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { simulate } from './engine';
import { PRESETS } from './presets';

describe('atomic-instructions: the “two steps” claim matches the engine', () => {
  it('test, then set takes two steps, so both threads can test before either sets; test-and-set takes one', () => {
    quoted('synchronization/atomic-instructions/content.en.mdx', 'two steps');
    quoted('synchronization/atomic-instructions/quiz.ts', 'two steps');
    const broken = PRESETS.find((p) => p.id === 'broken')!;
    const trace = simulate(broken.actions, broken.scenario);
    // T1 tests, T2 tests, T1 sets, T2 sets: each thread needs two steps to get in
    expect(trace.slice(1).map((s) => s.marks?.[0])).toEqual(['t1-0', 't2-0', 't1-1', 't2-1']);
    expect(trace[2]!.state.vars.lock).toBe(0); // both have seen the lock free
    expect(trace.at(-1)!.state.inside.filter((x) => x === 'cs')).toHaveLength(2);
    // with an atomic instruction one step tests and sets
    const tas = simulate([{ thread: 0 }], 'tas');
    expect(tas[1]!.state.inside[0]).toBe('cs');
    expect(tas[1]!.state.vars.lock).toBe(1);
  });
});
