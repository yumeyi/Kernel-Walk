import { describe, expect, it } from 'vitest';
import {
  CHART_KB,
  LIMITS,
  compute,
  curve,
  formatEfficiency,
  normalize,
  sizeForEfficiency,
  type HddInput,
} from './engine';
import { PRESETS } from './presets';

const base: HddInput = {
  rpm: 7200,
  seekMs: 9,
  mbps: 150,
  sizeKb: 4,
  overheadMs: 0,
  pattern: 'random',
};

describe('hdd access time', () => {
  it('7200 RPM: one revolution 8.33 ms, average rotational latency 4.17 ms', () => {
    const r = compute(base);
    expect(r.rotationMs).toBeCloseTo(8.333, 3);
    expect(r.rotLatencyMs).toBeCloseTo(4.167, 3);
  });

  it('random 4 KB read ≈ seek + rotation + tiny transfer', () => {
    const r = compute(base);
    expect(r.transferMs).toBeCloseTo((4 / 1024 / 150) * 1000, 6);
    expect(r.accessMs).toBeCloseTo(9 + 4.1667 + 0.026, 2);
    expect(r.throughputMBs).toBeLessThan(0.5);
    expect(r.efficiency).toBeLessThan(0.01);
  });

  it('sequential access has no seek and no rotational wait and approaches the media rate', () => {
    const r = compute({ ...base, pattern: 'sequential', sizeKb: 1024 * 100 });
    expect(r.seekMs).toBe(0);
    expect(r.rotLatencyMs).toBe(0);
    expect(r.throughputMBs).toBeCloseTo(150, 1);
  });

  it('throughput never exceeds the media rate and grows with request size', () => {
    const pts = curve(base);
    for (const [, v] of pts) expect(v).toBeLessThanOrEqual(base.mbps + 1e-9);
    for (let i = 1; i < pts.length; i++) expect(pts[i]![1]).toBeGreaterThanOrEqual(pts[i - 1]![1]);
  });

  it('a faster spindle cuts the rotational latency', () => {
    expect(compute({ ...base, rpm: 15000 }).rotLatencyMs).toBeCloseTo(2, 6);
  });

  it('sizeForEfficiency: a request of that size gets exactly that share of the media rate', () => {
    const kb = sizeForEfficiency(base, 0.5);
    expect(compute({ ...base, sizeKb: kb }).efficiency).toBeCloseTo(0.5, 2);
  });

  it('is total on garbage and extreme limits', () => {
    const n = normalize({
      rpm: NaN,
      seekMs: -1,
      mbps: Infinity,
      sizeKb: 1e12,
      overheadMs: 99,
      pattern: 'x' as never,
    });
    expect(n.rpm).toBe(LIMITS.rpm[0]);
    for (const sizeKb of [LIMITS.sizeKb[0], LIMITS.sizeKb[1]]) {
      const r = compute({ ...base, sizeKb });
      for (const v of Object.values(r)) expect(Number.isFinite(v) && v >= 0).toBe(true);
    }
  });

  it('presets are valid', () => {
    for (const p of PRESETS) expect(compute(p.input).accessMs).toBeGreaterThan(0);
  });

  it('sizeForEfficiency follows the access pattern', () => {
    const seq = { ...base, pattern: 'sequential' as const, overheadMs: 0.1 };
    const kb = sizeForEfficiency(seq, 0.5);
    expect(compute({ ...seq, sizeKb: kb }).efficiency).toBeCloseTo(0.5, 2);
    expect(sizeForEfficiency({ ...seq, overheadMs: 0 }, 0.5)).toBe(0);
  });

  it('stays finite and positive at the worst-case limits', () => {
    const worst = {
      rpm: LIMITS.rpm[0],
      seekMs: LIMITS.seekMs[1],
      mbps: LIMITS.mbps[0],
      sizeKb: LIMITS.sizeKb[0],
      overheadMs: LIMITS.overheadMs[1],
      pattern: 'random' as const,
    };
    const r = compute(worst);
    expect(r.throughputMBs).toBeGreaterThan(0.01);
    for (const [kb, v] of curve(worst))
      expect(Number.isFinite(kb) && Number.isFinite(v) && v > 0).toBe(true);
    expect(Number.isFinite(sizeForEfficiency(worst, 0.5))).toBe(true);
  });

  it('the sequential curve rises and reaches the media rate with no overhead', () => {
    const pts = curve({ ...base, pattern: 'sequential', overheadMs: 0 });
    for (const [, v] of pts) expect(v).toBeCloseTo(base.mbps, 6);
  });
});

describe('Fix16 hdd display', () => {
  it('L-U17-05: a tiny but nonzero share of time moving data is "< 0.1%", not "0%"', () => {
    const r = compute({
      rpm: 3600,
      seekMs: 20,
      mbps: 300,
      sizeKb: 0.5,
      overheadMs: 2,
      pattern: 'random',
    });
    expect(formatEfficiency(r.efficiency, 'en')).toBe('< 0.1%');
    expect(formatEfficiency(0.5, 'en')).toBe('50%');
  });

  it('L-U17-06: the chart covers every request size the input allows', () => {
    expect(CHART_KB).toEqual(LIMITS.sizeKb);
    const pts = curve(base);
    expect(pts[0]![0]).toBeCloseTo(LIMITS.sizeKb[0]);
    expect(pts.at(-1)![0]).toBeCloseTo(LIMITS.sizeKb[1]);
  });
});
