import { describe, expect, it } from 'vitest';
import { computeDeterministic, computeQueueing, LIMITS, niceTicks } from './engine';
import { PRESETS } from './presets';

describe('scheduling-evaluation engine', () => {
  it('Little’s law preset and exact M/M/1 metrics', () => {
    const little = computeQueueing(PRESETS.find((p) => p.id === 'little')!.queueing);
    expect(little.littleN).toBeCloseTo(18, 9);
    expect(little.rho).toBeCloseTo(0.6, 9);

    const mm1 = computeQueueing({ lambda: 5, waitSec: 1, mu: 10 });
    expect(mm1.stable).toBe(true);
    expect(mm1.rho).toBeCloseTo(0.5, 9);
    expect(mm1.wSys).toBeCloseTo(0.2, 9);
    expect(mm1.wQueue).toBeCloseTo(0.1, 9);
    expect(mm1.lSys).toBeCloseTo(1.0, 9);
  });

  it('handles unstable queueing inputs (λ >= μ) cleanly without NaN or negative values', () => {
    const unstable = computeQueueing({ lambda: 12, waitSec: 2, mu: 10 });
    expect(unstable.stable).toBe(false);
    expect(unstable.rho).toBeCloseTo(1.2, 9);
    expect(unstable.wSys).toBe(Infinity);
    expect(unstable.wQueue).toBe(Infinity);
  });

  it('deterministic preset [16, 2, 7, 26, 4] q=4 (our own numbers): FCFS 22, SJF 10, RR 18', () => {
    const det = computeDeterministic(PRESETS.find((p) => p.id === 'deterministic')!.deterministic);
    expect(det.fcfs.avgWaiting).toBe(22);
    expect(det.sjf.avgWaiting).toBe(10);
    expect(det.rr.avgWaiting).toBe(18);
    expect(det.bestPolicies).toEqual(['sjf']);
  });

  it('clamps out-of-range inputs safely within LIMITS', () => {
    const qWorst = computeQueueing({ lambda: -5, waitSec: 999, mu: 0 });
    expect(qWorst.lambda).toBe(LIMITS.lambda[0]);
    expect(qWorst.waitSec).toBe(LIMITS.waitSec[1]);
    expect(qWorst.mu).toBe(LIMITS.mu[0]);

    const dWorst = computeDeterministic({ bursts: [1], quantum: 99 });
    expect(dWorst.bursts).toHaveLength(LIMITS.minProcs);
    expect(dWorst.quantum).toBe(LIMITS.quantum[1]);
  });
  it('lists every policy tied for the lowest average wait', () => {
    const tie = computeDeterministic({ bursts: [1, 2, 3], quantum: 4 });
    expect(tie.fcfs.avgWaiting).toBeCloseTo(tie.sjf.avgWaiting, 9);
    expect(tie.bestPolicies).toEqual(['fcfs', 'sjf', 'rr']);
  });

  it('slider minimums are multiples of their steps (0.5, 0.1), so presets stay on the grid', () => {
    const onGrid = (v: number, step: number) => Math.abs(v / step - Math.round(v / step)) < 1e-9;
    expect(onGrid(LIMITS.lambda[0], 0.5)).toBe(true);
    expect(onGrid(LIMITS.waitSec[0], 0.1)).toBe(true);
    expect(onGrid(LIMITS.mu[0], 0.5)).toBe(true);
  });

  it('axis ticks step by 1, 2 or 5 x 10^n', () => {
    expect(niceTicks(46, 5, true)).toEqual([0, 10, 20, 30, 40, 50]);
    expect(niceTicks(9.9, 5)).toEqual([0, 2, 4, 6, 8]);
    expect(niceTicks(10, 5)).toEqual([0, 2, 4, 6, 8, 10]);
    expect(niceTicks(1.15, 5, true)).toEqual([0, 0.5, 1, 1.5]);
  });

  it('Fix16 L-U08-09: the curve starts at or before λ, so the marker is on it', () => {
    for (const [lambda, mu] of [
      [0.5, 25],
      [0.5, 10],
      [6.25, 10],
      [20, 25],
    ] as const) {
      const r = computeQueueing({ lambda, mu, waitSec: 1 });
      expect(r.curve[0]![0], `${lambda}/${mu}`).toBeLessThanOrEqual(lambda);
    }
  });
});
