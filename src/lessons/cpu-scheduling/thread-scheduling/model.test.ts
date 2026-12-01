import { describe, expect, it } from 'vitest';
import { code } from './code';
import { contentionSummary, MODES, REGION_INFO, REGIONS } from './model';
import { PRESETS } from './presets';

describe('thread-scheduling model', () => {
  it('computes equal-weight CPU shares under M:1, M:M, and 1:1 SCS', () => {
    const m1 = contentionSummary('pcs', 3, 1, 1);
    expect(m1.procShareA).toBeCloseTo(0.5, 9);
    expect(m1.procShareB).toBeCloseTo(0.5, 9);
    expect(m1.t1UserPeers).toBe(2);
    expect(m1.t1KernelPeers).toBe(2);

    const mm = contentionSummary('pcs', 3, 2, 1);
    expect(mm.procShareA).toBeCloseTo(2 / 3, 9);
    expect(mm.procShareB).toBeCloseTo(1 / 3, 9);
    expect(mm.t1KernelPeers).toBe(3);

    const scs = contentionSummary('scs', 3, 2, 1);
    expect(scs.procShareA).toBeCloseTo(0.75, 9);
    expect(scs.procShareB).toBeCloseTo(0.25, 9);
    expect(scs.t1UserPeers).toBe(0);
    expect(scs.t1KernelPeers).toBe(4);
  });

  it('defines localized info and valid code marks for every mode, region, and preset', () => {
    for (const m of MODES) {
      for (const r of REGIONS) {
        const info = REGION_INFO[m][r];
        expect(info.title.en).toBeTruthy();
        expect(info.title['zh-TW']).toBeTruthy();
        for (const mk of info.marks) {
          expect(code.marks[mk]?.length ?? 0, `${m}.${r}: unknown mark ${mk}`).toBeGreaterThan(0);
        }
      }
    }
    for (const p of PRESETS) {
      if (p.highlightMark) {
        expect(
          code.marks[p.highlightMark]?.length ?? 0,
          `${p.id}: unknown mark ${p.highlightMark}`,
        ).toBeGreaterThan(0);
      }
    }
  });
  it('every code mark is highlighted by some region or preset', () => {
    const used = new Set([
      ...MODES.flatMap((m) => REGIONS.flatMap((r) => REGION_INFO[m][r].marks)),
      ...PRESETS.flatMap((p) => (p.highlightMark ? [p.highlightMark] : [])),
    ]);
    expect(Object.keys(code.marks).filter((m) => !used.has(m))).toEqual([]);
  });
  it('each mode highlights only the getscope branch it takes, and LWPs no puts line', () => {
    for (const r of REGIONS) {
      expect(REGION_INFO.pcs[r].marks, r).not.toContain('scs-branch');
      expect(REGION_INFO.scs[r].marks, r).not.toContain('pcs-branch');
    }
    expect(REGION_INFO.pcs.lwps.marks).not.toContain('pcs-branch');
  });
});
