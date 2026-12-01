import { describe, expect, it } from 'vitest';
import { RANGES, PRESETS } from './presets';
import { compute, overheadCurve, splitBytes } from './engine';

const base = { vaBits: 32, paBits: 32, pageShift: 12, pteBytes: 4, procKiB: 1024 };

describe('page size calculator', () => {
  it('32-bit, 4 KB, 4-byte entries: 20/12 bit split and a 4 MB flat table', () => {
    const r = compute(base);
    expect(r).toMatchObject({ offsetBits: 12, pageNumberBits: 20, frameNumberBits: 20 });
    expect(r.pages).toBe(2 ** 20);
    expect(r.flatTableBytes).toBe(4 * 1024 * 1024);
    expect(r.flatTablePages).toBe(1024);
    expect(r.spareEntryBits).toBe(12);
  });

  it('x86-64: 36 page-number bits and a 512 GB flat table', () => {
    const r = compute({ vaBits: 48, paBits: 52, pageShift: 12, pteBytes: 8, procKiB: 1024 });
    expect(r.pageNumberBits).toBe(36);
    expect(r.frameNumberBits).toBe(40);
    expect(r.flatTableBytes).toBe(512 * 1024 ** 3);
    expect(r.spareEntryBits).toBe(24);
  });

  it('ARMv7-A LPAE: 32-bit virtual, 40-bit physical, 4 KB pages → 2^20 pages, 2^28 frames, 20/28/12 bits', () => {
    const r = compute({ ...base, paBits: 40, pteBytes: 8 });
    expect(r.pages).toBe(2 ** 20);
    expect(r.frames).toBe(2 ** 28);
    expect([r.pageNumberBits, r.frameNumberBits, r.offsetBits]).toEqual([20, 28, 12]);
    expect(r.flatTableBytes).toBe(8 * 1024 * 1024);
  });

  it('a page larger than the process: one entry, P − s wasted, expected = actual', () => {
    const r = compute({ vaBits: 48, paBits: 52, pageShift: 30, pteBytes: 8, procKiB: 64 });
    expect(r.pageExceedsProc).toBe(true);
    expect(r.lastPageWaste).toBe(2 ** 30 - 64 * 1024);
    expect(r.expectedOverhead).toBe(8 + 2 ** 30 - 64 * 1024);
  });

  it('caps an oversized process and tolerates non-finite input', () => {
    expect(
      compute({ ...base, vaBits: 16, paBits: 16, pageShift: 12, procKiB: 1024 }).procClamped,
    ).toBe(true);
    const r = compute({ ...base, procKiB: NaN, pteBytes: NaN });
    expect(Number.isFinite(r.expectedOverhead)).toBe(true);
  });

  it('optimal page size for s = 2 MB, e = 4 is exactly 4 KB (project-chosen values)', () => {
    const r = compute({ ...base, procKiB: 2048 });
    expect(r.optimalBytes).toBe(4096);
  });

  it('expected overhead is minimal at the optimum among powers of two', () => {
    const r = compute({ ...base, procKiB: 2048 });
    const curve = overheadCurve(r.procBytes, 4);
    const best = curve.reduce((a, b) => (b.total < a.total ? b : a));
    expect(best.page).toBe(4096);
  });

  it('exact waste in the last page of this process', () => {
    // 10 KiB process, 4 KB pages: 3 pages, 2 KiB wasted, 3 entries
    const r = compute({ ...base, procKiB: 10 });
    expect(r.procPages).toBe(3);
    expect(r.lastPageWaste).toBe(2048);
  });

  it('flags frame numbers that do not fit in the entry', () => {
    const r = compute({ vaBits: 48, paBits: 52, pageShift: 9, pteBytes: 4, procKiB: 64 });
    expect(r.spareEntryBits).toBeLessThan(0);
  });

  it('clamps the page shift to the address widths', () => {
    const r = compute({ ...base, vaBits: 16, paBits: 16, pageShift: 30 });
    expect(r.clamped).toBe(true);
    expect(r.shift).toBe(16);
    expect(r.pageNumberBits).toBe(0);
    expect(r.pages).toBe(1);
  });

  it('never throws or returns negative/NaN values over the whole UI range', () => {
    for (const va of [RANGES.vaBits[0], RANGES.vaBits[1]])
      for (const pa of [RANGES.paBits[0], RANGES.paBits[1]])
        for (const k of [RANGES.pageShift[0], RANGES.pageShift[1]])
          for (const e of [RANGES.pteBytes[0], RANGES.pteBytes[1]])
            for (const s of [RANGES.procKiB[0], RANGES.procKiB[1]]) {
              const r = compute({ vaBits: va, paBits: pa, pageShift: k, pteBytes: e, procKiB: s });
              for (const [name, v] of Object.entries(r)) {
                if (typeof v === 'number') {
                  expect(Number.isFinite(v), `${name} for ${va},${pa},${k},${e},${s}`).toBe(true);
                  if (name !== 'spareEntryBits') expect(v, name).toBeGreaterThanOrEqual(0);
                }
              }
            }
  });

  it('every preset computes without clamping surprises', () => {
    for (const p of PRESETS) expect(compute(p.input).pages).toBeGreaterThanOrEqual(1);
  });

  it('formats byte counts with binary units', () => {
    expect(splitBytes(4096)).toEqual({ value: 4, unit: 'KB' });
    expect(splitBytes(512)).toEqual({ value: 512, unit: 'B' });
    expect(splitBytes(2 ** 39)).toEqual({ value: 512, unit: 'GB' });
  });
});
