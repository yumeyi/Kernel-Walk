import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { MODES, simulate } from './engine';
import { PRESETS } from './presets';

describe('system-evolution: the conventions match the engine', () => {
  it('every job is present at time 0: in tick 0 it runs, waits or does I/O, in every preset and mode', () => {
    quoted('overview/system-evolution/conventions.en.mdx', 'time 0');
    quoted('overview/system-evolution/conventions.zh-TW.mdx', '時間 0');
    for (const p of PRESETS)
      for (const mode of MODES) {
        const states = simulate({ mode, jobs: p.jobs, quantum: p.quantum }).map((s) => s.state);
        expect(states[0]!.t).toBe(0);
        const tick0 = states[1]!.timeline.map((row) => row[0]);
        expect(
          tick0.every((c) => c === 'run' || c === 'ready' || c === 'io'),
          `${p.id} ${mode}`,
        ).toBe(true);
      }
  });
});
