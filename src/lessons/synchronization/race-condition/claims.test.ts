import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { INITIAL_COUNTER, simulate } from './engine';

describe('race-condition: the conventions match the engine', () => {
  it('an update is 3 steps without a lock and 5 with the mutex; the counter starts at 7', () => {
    quoted('synchronization/race-condition/conventions.en.mdx', '3 steps');
    quoted('synchronization/race-condition/conventions.en.mdx', '5 steps');
    const alone = (n: number, mode: 'race' | 'mutex') =>
      simulate(
        Array.from({ length: n }, () => ({ thread: 0 as const })),
        mode,
      );
    for (const [mode, steps, value] of [
      ['race', 3, 8],
      ['mutex', 5, 8],
    ] as const) {
      const trace = alone(steps + 1, mode);
      expect(trace[0]!.state.counter).toBe(INITIAL_COUNTER);
      // every step runs one instruction, and the thread is done after the last one
      expect(
        trace.slice(1, steps + 1).map((s) => s.state.threads[0].pc),
        mode,
      ).toEqual(Array.from({ length: steps }, (_, i) => i + 1));
      expect(trace[steps]!.state.counter, mode).toBe(value);
      // a further step by the finished thread changes nothing
      expect(trace[steps + 1]!.state.last, mode).toBeNull();
    }
  });
});
