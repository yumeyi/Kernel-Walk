import { describe, expect, it } from 'vitest';
import { costs, curves, normalize, RANGES, TIMESLICE_US, type LockInput } from './engine';
import { PRESETS } from './presets';

const base: LockInput = { waitUs: 1, switchUs: 2, holderRunning: true };

describe('mutex vs spinlock model', () => {
  it('spinning wins for waits shorter than two context switches, sleeping for longer ones', () => {
    expect(costs({ ...base, waitUs: 1 }).best).toBe('spin');
    expect(costs({ ...base, waitUs: 3.9 }).best).toBe('spin');
    expect(costs({ ...base, waitUs: 4.1 }).best).toBe('block');
    expect(costs(base).threshold).toBe(4); // 2c
  });

  it('numbers: spin = wait, block = 2c, hybrid = wait or 4c', () => {
    const short = costs({ ...base, waitUs: 1 });
    expect([short.spin, short.block, short.hybrid]).toEqual([1, 4, 1]);
    const long = costs({ ...base, waitUs: 100 });
    expect([long.spin, long.block, long.hybrid]).toEqual([100, 4, 8]);
  });

  it('spin-then-block is never worse than twice the best choice', () => {
    for (const w of [0.05, 0.5, 1, 3.99, 4, 4.01, 5, 40, 400, 10_000]) {
      for (const c of [0.2, 1, 2, 10, 50]) {
        const r = costs({ waitUs: w, switchUs: c, holderRunning: true });
        expect(r.hybridRatio).toBeGreaterThanOrEqual(1 - 1e-12);
        expect(r.hybridRatio).toBeLessThanOrEqual(2 + 1e-12);
      }
    }
    // the worst case is every wait above the threshold, not only one just above it (Fix14)
    expect(costs({ ...base, waitUs: 4.0001 }).hybridRatio).toBeCloseTo(2, 3);
    for (const w of [6.1, 7, 12, 300]) {
      expect(costs({ ...base, waitUs: w }).hybridRatio, String(w)).toBeCloseTo(2, 9);
    }
  });

  it('a holder that is not running makes spinning cost a whole time slice', () => {
    const r = costs({ ...base, waitUs: 1, holderRunning: false });
    expect(r.spin).toBe(TIMESLICE_US);
    expect(r.best).toBe('block');
  });

  it('clamps inputs and never returns NaN', () => {
    const r = costs({ waitUs: NaN, switchUs: -5, holderRunning: true });
    for (const v of Object.values(r))
      if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
    expect(normalize({ waitUs: 1e9, switchUs: 1e9, holderRunning: true }).waitUs).toBe(
      RANGES.waitUs[1],
    );
  });

  it('the curves cover the range and cross at the break-even point', () => {
    const c = curves(base);
    expect(c.spin).toHaveLength(60);
    expect(c.spin[0]![0]).toBeCloseTo(RANGES.waitUs[0], 9);
    expect(c.spin.at(-1)![0]).toBeCloseTo(RANGES.waitUs[1], 6);
    for (let i = 0; i < c.spin.length; i++) {
      const x = c.spin[i]![0];
      if (x < 3.5) expect(c.spin[i]![1]).toBeLessThan(c.block[i]![1]);
      if (x > 4.5) expect(c.spin[i]![1]).toBeGreaterThan(c.block[i]![1]);
    }
  });

  it('presets are valid inputs', () => {
    expect(PRESETS.length).toBeGreaterThanOrEqual(2);
    for (const p of PRESETS) expect(normalize(p.input)).toEqual(p.input);
  });
});
