import { describe, expect, it } from 'vitest';
import {
  costs,
  curves,
  display,
  fmt,
  normalize,
  RANGES,
  TIMESLICE_US,
  type LockInput,
} from './engine';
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
    // the worst case is every wait above the threshold, not only one just above it (Fix14); the
    // smallest wait that reads above 2c = 4.00 is 4.01 (4.0001 reads 4.00, a tie: Fix16 L-U09-05)
    expect(costs({ ...base, waitUs: 4.01 }).hybridRatio).toBeCloseTo(2, 2);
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

// Fix16 L-U09-05: a wait that reads the same as 2c on screen (4.004 vs 4.00, 20.0 vs 19.98) was
// judged by the unrounded value: "Spin 4.00, Sleep 4.00, cheapest sleep, ×2.00".
describe('mutex-spinlock compares the values it shows', () => {
  it.each([
    [4.004, 2],
    [20, 9.99],
    [4, 2],
  ])('wait %s µs, c = %s µs: a tie on screen is a tie', (waitUs, switchUs) => {
    const r = costs({ waitUs, switchUs, holderRunning: true });
    expect(fmt(r.spin)).toBe(fmt(r.block));
    expect(r.best).toBe('spin');
    expect(r.freeInTime).toBe(true);
    expect(r.hybridRatio.toFixed(2)).toBe('1.00');
  });
  it('display() rounds as fmt() writes', () => {
    expect(display(4.004)).toBe(4);
    expect(display(19.98)).toBe(20);
    expect(display(123.4)).toBe(123);
    expect(fmt(19.98)).toBe('20.0');
  });
  it('a wait that reads larger than 2c still favours sleep', () => {
    const r = costs({ waitUs: 4.01, switchUs: 2, holderRunning: true });
    expect(r.best).toBe('block');
    expect(r.freeInTime).toBe(false);
  });
});

// Fix16 L-U09-06: with the holder preempted there is no break-even wait; 2c is only the threshold.
describe('mutex-spinlock break-even', () => {
  it('exists only while the holder runs', () => {
    for (const p of PRESETS) {
      const r = costs(p.input);
      expect(r.hasBreakEven, p.id).toBe(p.input.holderRunning);
      if (!r.hasBreakEven) expect(r.best, p.id).toBe('block');
    }
  });
});
