import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { simulate } from './engine';
import { PRESETS } from './presets';

describe('proportional-share: the Try this numbers match the engine', () => {
  it('stride preset: at step 17 (t = 16) all three pass values are 250, and not one step earlier', () => {
    quoted('cpu-scheduling/proportional-share/content.en.mdx', 'step 17');
    quoted('cpu-scheduling/proportional-share/content.zh-TW.mdx', '第 17 步');
    const trace = simulate(PRESETS.find((p) => p.id === 'stride')!.input);
    const step17 = trace[16]!.state;
    expect(step17.time).toBe(16);
    expect(step17.procs.map((p) => p.pass)).toEqual([250, 250, 250]);
    expect(new Set(trace[15]!.state.procs.map((p) => p.pass)).size).toBeGreaterThan(1);
  });
});
