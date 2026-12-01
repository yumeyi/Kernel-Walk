import { describe, expect, it } from 'vitest';
import { LIMITS, compute, coreSamples, curves, speedup, timeline } from './engine';
import { PRESETS } from './presets';

describe('Amdahl’s law', () => {
  it('first preset: 20% serial → 5/3× on 2 cores, 2.5× on 4 cores, limit 5×', () => {
    const input = PRESETS.find((p) => p.id === 'fifth-serial')!.input;
    expect(compute({ ...input, cores: 2 }).speedup).toBeCloseTo(5 / 3, 10);
    expect(compute(input).speedup).toBeCloseTo(2.5, 10);
    expect(compute(input).limit).toBeCloseTo(5, 10);
  });
  it('the limit is 1/s and cores never exceed it', () => {
    const r = compute({ serialPct: 25, cores: 1024 });
    expect(r.limit).toBe(4);
    expect(r.speedup).toBeLessThan(4);
    expect(r.speedup).toBeGreaterThan(3.98);
  });
  it('one core gives no speedup; 0% serial gives linear speedup; 100% serial never helps', () => {
    expect(compute({ serialPct: 30, cores: 1 }).speedup).toBe(1);
    expect(compute({ serialPct: 0, cores: 64 }).speedup).toBeCloseTo(64, 10);
    expect(compute({ serialPct: 100, cores: 1024 }).speedup).toBe(1);
    expect(compute({ serialPct: 0, cores: 8 }).limit).toBe(Infinity);
    expect(compute({ serialPct: 0, cores: 8 }).coresFor90).toBe(Infinity);
    // A fully (or almost fully) serial program still needs one core, never 0.
    expect(compute({ serialPct: 100, cores: 8 }).coresFor90).toBe(1);
    expect(compute({ serialPct: 95, cores: 8 }).coresFor90).toBe(1);
    expect(Math.ceil(compute({ serialPct: 7.5, cores: 8 }).coresFor90)).toBe(111);
    expect(Math.ceil(compute({ serialPct: 18, cores: 8 }).coresFor90)).toBe(41);
  });
  it('efficiency and time are consistent with the speedup', () => {
    const r = compute({ serialPct: 10, cores: 16 });
    expect(r.efficiency).toBeCloseTo(r.speedup / 16, 12);
    expect(r.timeFrac).toBeCloseTo(0.1 + 0.9 / 16, 12);
  });
  it('90% of the limit needs 9(1−s)/s cores', () => {
    const r = compute({ serialPct: 10, cores: 1 });
    expect(r.coresFor90).toBeCloseTo(81, 10);
    expect(speedup(0.1, 81)).toBeCloseTo(0.9 * 10, 10);
  });
  it('Gustafson’s scaled speedup grows nearly linearly', () => {
    expect(compute({ serialPct: 10, cores: 100 }).gustafson).toBeCloseTo(90.1, 10);
  });
  it('clamps hostile input without NaN', () => {
    for (const input of [
      { serialPct: NaN, cores: NaN },
      { serialPct: -5, cores: 0 },
      { serialPct: 1000, cores: 1e9 },
      { serialPct: Infinity, cores: -Infinity },
    ]) {
      const r = compute(input);
      expect(Number.isNaN(r.speedup)).toBe(false);
      expect(r.cores).toBeGreaterThanOrEqual(LIMITS.cores[0]);
      expect(r.cores).toBeLessThanOrEqual(LIMITS.cores[1]);
      expect(r.speedup).toBeGreaterThanOrEqual(1);
    }
  });
  it('curves cover 1…1024 and stay ordered Amdahl ≤ Gustafson ≤ ideal', () => {
    const ns = coreSamples();
    expect(ns[0]).toBe(1);
    expect(ns.at(-1)).toBe(1024);
    const c = curves(0.2);
    c.amdahl.forEach(([n, y], i) => {
      expect(y).toBeLessThanOrEqual(c.gustafson[i]![1] + 1e-9);
      expect(c.gustafson[i]![1]).toBeLessThanOrEqual(n + 1e-9);
    });
  });
  it('timeline: serial part only on core 0; at most 8 lanes; total shrinks with cores', () => {
    const lanes = timeline({ serialPct: 25, cores: 4 });
    expect(lanes).toHaveLength(4);
    expect(lanes[0]).toMatchObject({ serial: 25, idleStart: 0, parallel: 18.75 });
    expect(lanes[1]).toMatchObject({ serial: 0, idleStart: 25, parallel: 18.75 });
    expect(timeline({ serialPct: 25, cores: 1024 })).toHaveLength(8);
    const l = lanes[0]!;
    expect(l.serial + l.parallel).toBeCloseTo(
      100 / compute({ serialPct: 25, cores: 4 }).speedup,
      10,
    );
  });
});
