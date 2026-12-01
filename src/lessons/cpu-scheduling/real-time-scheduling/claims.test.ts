import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { simulate } from './engine';
import { PRESETS } from './presets';

const input = (id: string) => PRESETS.find((p) => p.id === id)!.input;

describe('real-time-scheduling: the Try this numbers match the engine', () => {
  it('EDF at t = 10 runs T2 (deadline 16, before T1’s 20), finishes it by 12 and misses nothing at 16', () => {
    quoted('cpu-scheduling/real-time-scheduling/content.zh-TW.mdx', '時間 16');
    const edf = simulate(input('edf-saves')).map((s) => s.state);
    const at10 = edf.find((s) => s.time === 10)!;
    expect(at10.tasks.map((t) => t.deadline)).toEqual([20, 16]);
    expect(at10.running).toBe(1);
    const at12 = edf.find((s) => s.time === 12)!;
    expect(at12.tasks[1]!.remaining).toBe(0);
    expect(at12.running).toBe(0);
    expect(edf.at(-1)!.misses).toEqual([]);
    // RM on the same tasks misses T2's deadline at 16
    expect(
      simulate(input('rm-miss'))
        .at(-1)!
        .state.misses.some((m) => m.task === 1 && m.time === 16),
    ).toBe(true);
  });
});
