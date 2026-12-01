import { describe, expect, it } from 'vitest';
import { codeFor } from './code';
import { LIMITS, metrics, simulate, STRIDE_NUMERATOR } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('proportional-share engine', () => {
  it('stride preset (200/80/400) reaches the exact 5:2:10 ratio after 17 ticks', () => {
    const preset = PRESETS.find((p) => p.id === 'stride')!;
    const trace = simulate(preset.input);

    // After 17 ticks (index 16 finished tick 16 => ticksCompleted = 17), passes equalize at 250.
    const at17 = trace[16]!.state;
    expect(at17.ticksCompleted).toBe(17);
    expect(at17.procs.map((p) => p.stride)).toEqual([
      STRIDE_NUMERATOR / 200,
      STRIDE_NUMERATOR / 80,
      STRIDE_NUMERATOR / 400,
    ]);
    expect(at17.procs.map((p) => p.count)).toEqual([5, 2, 10]);
    expect(at17.procs.map((p) => p.pass)).toEqual([250, 250, 250]);

    // Basic stride starts all passes at 0, so the error stays bounded (< 1.5) at every step
    // and is exactly zero at every 17-tick cycle.
    for (const step of trace) {
      const t = step.state.ticksCompleted;
      for (const p of step.state.procs) {
        expect(Math.abs(p.count - t * p.targetShare)).toBeLessThan(1.5);
        if (t % 17 === 0) expect(p.count).toBeCloseTo(t * p.targetShare, 9);
      }
    }
  });

  it('the longer lottery run ends close to the 200 : 80 : 400 target (its label says it converges)', () => {
    const s = simulate(PRESETS.find((p) => p.id === 'lottery-long')!.input).at(-1)!.state;
    for (const p of s.procs)
      expect(Math.abs(p.count - p.targetShare * s.ticksCompleted)).toBeLessThan(1.5);
  });

  it('runs deterministic lottery scheduling with in-range winning tickets', () => {
    const preset = PRESETS.find((p) => p.id === 'lottery-long')!;
    const a = simulate(preset.input);
    const b = simulate(preset.input);
    expect(a).toEqual(b);

    const total = preset.input.procs.reduce((s, p) => s + p.tickets, 0);
    for (const s of a) {
      if (!s.state.done) {
        expect(s.state.winningTicket).toBeGreaterThanOrEqual(0);
        expect(s.state.winningTicket).toBeLessThan(total);
      }
    }
  });

  it('balances groups equally under Fair-Share regardless of process count per group', () => {
    const preset = PRESETS.find((p) => p.id === 'fair-share-groups')!;
    const trace = simulate(preset.input);
    const final = trace.at(-1)!.state;
    expect(final.groups[0]!.count).toBe(12);
    expect(final.groups[1]!.count).toBe(12);
    expect(final.procs.map((p) => p.count)).toEqual([12, 4, 4, 4]);
    expect(metrics(trace).maxAbsErrorPct).toBeCloseTo(0, 9);
  });

  it('emits valid strings keys and code marks for every preset', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      const trace = simulate(p.input);
      const code = codeFor(p.input.mode);
      for (const step of trace) {
        expect(keys.has(step.narration.key), step.narration.key).toBe(true);
        for (const m of step.marks ?? []) {
          expect(code.marks[m]?.length ?? 0, `${p.id}: unknown mark ${m}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('never throws on worst-case or malformed UI limits', () => {
    const worst = simulate({
      mode: 'fair-share',
      procs: Array.from({ length: LIMITS.maxProcs + 2 }, (_, i) => ({
        id: `P${i + 1}`,
        tickets: i % 2 === 0 ? LIMITS.tickets[1] * 3 : -10,
        group: 'A',
      })),
      ticks: LIMITS.ticks[1] * 2,
      seed: -1,
      groupWeights: { A: 999, B: 0 },
    });
    const final = worst.at(-1)!.state;
    expect(final.procs).toHaveLength(LIMITS.maxProcs);
    expect(final.ticksCompleted).toBe(LIMITS.ticks[1]);
    expect(final.done).toBe(true);
  });
});
