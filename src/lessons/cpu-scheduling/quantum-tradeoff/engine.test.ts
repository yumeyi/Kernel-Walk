import { describe, expect, it } from 'vitest';
import { compute, LIMITS, runFCFS, runRR } from './engine';
import { PRESETS } from './presets';

describe('quantum-tradeoff engine', () => {
  it('non-monotonic turnaround on [5, 2, 8, 3] (values quoted in content.mdx and quiz)', () => {
    expect(PRESETS[0]!.input.bursts).toEqual([5, 2, 8, 3]);
    const res = compute({ bursts: [5, 2, 8, 3], quantum: 4, contextSwitch: 0 });
    const first8 = res.sweep.slice(0, 8).map((p) => p.avgTurnaround);
    expect(first8).toEqual([12.25, 12.25, 11.75, 12.75, 11.25, 11.5, 11.75, 11.25]);
    expect(res.sweep[8]!.avgTurnaround).toBe(11.25); // q >= max burst: FCFS
    expect(res.isNonMonotonic).toBe(true);
    expect(res.bestTurnaroundQ).toBe(5);
    // quiz: completion times at q = 5
    expect(runRR([5, 2, 8, 3], 5, 0).avgTurnaround).toBe(45 / 4);
  });

  it('reproduces classic convoy effect [24, 3, 3] under FCFS vs RR q=4', () => {
    const res = compute({ bursts: [24, 3, 3], quantum: 4, contextSwitch: 0 });
    expect(res.fcfs.avgTurnaround).toBe(27);
    expect(res.fcfs.avgWaiting).toBe(17);
    expect(res.fcfs.avgResponse).toBe(17);

    expect(res.rr.avgTurnaround).toBeCloseTo(47 / 3, 9);
    expect(res.rr.avgWaiting).toBeCloseTo(17 / 3, 9);
    expect(res.rr.avgResponse).toBeCloseTo(11 / 3, 9);
    expect(res.rr.switches).toBe(3);
  });

  it('computes switch overhead and utilization for [10, 10, 10] q=1 cs=1', () => {
    const r = runRR([10, 10, 10], 1, 1);
    expect(r.switches).toBe(29);
    expect(r.overheadTime).toBe(29);
    expect(r.makespan).toBe(59);
    expect(r.utilization).toBeCloseTo(30 / 59, 9);
  });

  it('converges to FCFS when quantum >= max burst', () => {
    const bursts = [8, 4, 12, 3];
    const rr = runRR(bursts, 12, 1);
    const fcfs = runFCFS(bursts, 1);
    expect(rr.avgTurnaround).toBeCloseTo(fcfs.avgTurnaround, 9);
    expect(rr.avgResponse).toBeCloseTo(fcfs.avgResponse, 9);
    expect(rr.switches).toBe(fcfs.switches);
  });

  it('clamps extreme and malformed inputs within LIMITS without throwing', () => {
    for (const p of PRESETS) {
      const out = compute(p.input);
      expect(out.rr.utilization).toBeGreaterThan(0);
      expect(out.rr.utilization).toBeLessThanOrEqual(1);
    }
    const worst = compute({
      bursts: Array(LIMITS.maxProcs + 4).fill(LIMITS.burst[1] * 10),
      quantum: -5,
      contextSwitch: 99,
    });
    expect(worst.bursts).toHaveLength(LIMITS.maxProcs);
    expect(worst.quantum).toBe(LIMITS.quantum[0]);
    expect(worst.contextSwitch).toBe(LIMITS.contextSwitch[1]);
    expect(worst.rr.avgWaiting).toBeGreaterThanOrEqual(0);
    expect(worst.rr.utilization).toBeGreaterThan(0);

    const empty = compute({ bursts: [], quantum: Number.NaN, contextSwitch: Number.NaN });
    expect(empty.bursts).toHaveLength(LIMITS.minProcs);
    expect(empty.rr.makespan).toBeGreaterThan(0);
  });
});
