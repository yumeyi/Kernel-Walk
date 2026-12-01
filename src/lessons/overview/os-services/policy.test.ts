import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  PRESETS,
  evaluate,
  matchingPreset,
  normalize,
  presetInput,
  verdict,
} from './policy';

describe('mechanism vs policy: time-slice calculator', () => {
  it('computes overhead = s / (q + s) and worst wait = (n − 1)·q + n·s', () => {
    const r = evaluate({ quantumMs: 10, tasks: 4, switchUs: 5 });
    expect(r.overhead).toBeCloseTo(0.005 / 10.005, 6);
    expect(r.worstWaitMs).toBeCloseTo(3 * 10 + 4 * 0.005, 6);
  });
  it('each preset produces the verdict its name promises (at the default switch cost)', () => {
    const want = { interactive: 'ok', balanced: 'ok', throughput: 'long', tiny: 'tiny' } as const;
    for (const p of PRESETS)
      expect(verdict(evaluate({ ...p, switchUs: LIMITS.switchUs }))).toBe(want[p.id]);
  });
  it('a shorter quantum costs more overhead but gives a shorter wait', () => {
    const a = evaluate({ quantumMs: 1, tasks: 4, switchUs: 5 });
    const b = evaluate({ quantumMs: 50, tasks: 4, switchUs: 5 });
    expect(a.overhead).toBeGreaterThan(b.overhead);
    expect(a.worstWaitMs).toBeLessThan(b.worstWaitMs);
  });
  it('clamps junk input and never returns NaN or negatives', () => {
    for (const q of [NaN, -5, 0, 1e9, Infinity]) {
      const r = evaluate({ quantumMs: q, tasks: NaN, switchUs: -1 });
      expect(Number.isFinite(r.overhead) && r.overhead >= 0 && r.overhead < 1).toBe(true);
      expect(Number.isFinite(r.worstWaitMs) && r.worstWaitMs >= 0).toBe(true);
    }
    expect(normalize({ quantumMs: 1e9, tasks: 99, switchUs: 5 })).toEqual({
      quantumMs: LIMITS.maxQ,
      tasks: LIMITS.maxTasks,
      switchUs: 5,
    });
    expect(PRESETS.length).toBeGreaterThanOrEqual(2);
  });
  it('presets set every input; a preset matches only when q, n and s all equal it', () => {
    for (const p of PRESETS) {
      const input = presetInput(p.id)!;
      expect(input).toEqual({ quantumMs: p.quantumMs, tasks: p.tasks, switchUs: LIMITS.switchUs });
      expect(matchingPreset(input)).toBe(p.id);
      expect(matchingPreset({ ...input, tasks: 10 })).toBe('');
      expect(matchingPreset({ ...input, switchUs: 100 })).toBe('');
    }
    expect(matchingPreset({ quantumMs: 20.0000000001, tasks: 4, switchUs: 5 })).toBe('balanced');
  });
});
