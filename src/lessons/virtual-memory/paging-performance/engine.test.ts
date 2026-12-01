import { describe, expect, it } from 'vitest';
import { budgetOneIn, compute, curve, eat, maxFaultRate, splitTime } from './engine';
import { PRESETS } from './presets';

describe('effective access time', () => {
  it('hard-disk preset: ma = 100 ns, pft = 5 ms, p = 1/2000 → EAT ≈ 2.6 µs (about 26× slower)', () => {
    const r = compute(PRESETS.find((p) => p.id === 'hdd')!.input);
    expect(r.eatNs).toBeCloseTo(2599.95, 6);
    expect(r.slowdown).toBeCloseTo(26, 1);
  });

  it('hard-disk preset: < 10% degradation needs fewer than one fault per 499,990 accesses', () => {
    const r = compute(PRESETS.find((p) => p.id === 'hdd')!.input);
    expect(r.maxP).toBeCloseTo(10 / 4_999_900, 15);
    expect(Math.round(r.maxOneIn)).toBe(499_990);
    // At exactly the bound, EAT is exactly 10% above ma.
    expect(eat(100, 5_000_000, r.maxP)).toBeCloseTo(110, 9);
  });

  it('the rarer hard-disk preset stays within the 10% budget, the default one does not', () => {
    const byId = (id: string) => compute(PRESETS.find((p) => p.id === id)!.input);
    expect(byId('hdd').slowdown).toBeGreaterThan(1.1);
    expect(byId('hdd-rare').slowdown).toBeLessThan(1.1);
  });

  it('p = 0 gives ma; p = 1 gives pft', () => {
    expect(eat(200, 5000, 0)).toBe(200);
    expect(eat(200, 5000, 1)).toBe(5000);
  });

  it('no fault rate is "too high" when faults are not slower than memory', () => {
    expect(maxFaultRate(200, 150, 0.1)).toBe(Infinity);
  });

  it('fault share approaches 1 as p grows', () => {
    expect(
      compute({ maNs: 100, pftNs: 1e6, oneIn: 10, maxSlowdownPct: 10 }).faultShare,
    ).toBeGreaterThan(0.999);
  });

  it('curve is increasing on a log grid', () => {
    const c = curve(200, 8e6);
    for (let i = 1; i < c.length; i++) expect(c[i]![1]).toBeGreaterThan(c[i - 1]![1]);
  });

  it('picks readable time units', () => {
    expect(splitTime(8199.8)).toEqual({ value: 8.1998, unit: 'µs' });
    expect(splitTime(8e6)).toEqual({ value: 8, unit: 'ms' });
    expect(splitTime(200).unit).toBe('ns');
  });

  // L-virtual-memory-09: a limit of 0.833 faults per access was shown as “≤ 1 per access”
  it('rounds the budget up to a whole number of accesses per fault', () => {
    const r = compute({ maNs: 1000, pftNs: 2200, maxSlowdownPct: 100, oneIn: 1000 });
    expect(r.maxP).toBeCloseTo(1000 / 1200, 6);
    expect(budgetOneIn(r.maxP)).toBe(2);
    // the promised rate (1 / N) never exceeds the limit
    for (const maxP of [0.9, 0.5, 0.4, 1 / 3, 1e-6, 2e-6])
      expect(1 / budgetOneIn(maxP)).toBeLessThanOrEqual(maxP + 1e-12);
    expect(budgetOneIn(1)).toBe(1);
    expect(budgetOneIn(1 / 499_990)).toBe(499_990);
  });
});
