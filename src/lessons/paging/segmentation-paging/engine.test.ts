import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  CONFIGS,
  dataFrameOf,
  effectiveLimit,
  linearOf,
  PHASES,
  ptFrameOf,
  SCENARIOS,
  simulate,
  splitLinear,
  splitSelector,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const last = (id: (typeof SCENARIOS)[number]) => simulate(id).at(-1)!.state;

describe('segmentation with paging (IA-32)', () => {
  it('splits selector 0x1B and 0x2B into index, TI and RPL', () => {
    expect(splitSelector(0x1b)).toEqual({ index: 3, ti: 0, rpl: 3 });
    expect(splitSelector(0x2b)).toEqual({ index: 5, ti: 0, rpl: 3 });
    expect(splitSelector(0xfffd)).toEqual({ index: 0x1fff, ti: 1, rpl: 1 });
  });

  it('granularity 1 turns a 20-bit limit field into a 4 GiB maximum', () => {
    expect(effectiveLimit({ base: 0, limit: 0xfffff, g: true, dpl: 3, present: true })).toBe(
      0xffffffff,
    );
    expect(effectiveLimit({ base: 0, limit: 0x3ff, g: true, dpl: 3, present: true })).toBe(
      0x3fffff,
    );
    expect(effectiveLimit({ base: 0, limit: 0x3ff, g: false, dpl: 3, present: true })).toBe(0x3ff);
  });

  it('linear = base + offset modulo 2^32', () => {
    const d = { base: 0xfffff000, limit: 0xfffff, g: true, dpl: 3, present: true };
    expect(linearOf(d, 0x2000)).toBe(0x1000);
    expect(linearOf(CONFIGS.segmented.descriptor, CONFIGS.segmented.offset)).toBe(0x00523abc);
  });

  it('segmented scenario: linear 0x00523ABC → directory 1, table 0x123, offset 0xABC', () => {
    expect(splitLinear(0x00523abc)).toEqual({ dir: 1, tbl: 0x123, pageOff: 0xabc });
    const s = last('segmented');
    expect(s.linear).toBe(0x00523abc);
    expect(s.physical).toBe(dataFrameOf(1, 0x123) * 4096 + 0xabc);
    expect(s.accesses).toBe(4);
    expect(s.ptFrame).toBe(ptFrameOf(1));
  });

  it('flat model: the linear address equals the offset', () => {
    expect(last('flat').linear).toBe(CONFIGS.flat.offset);
  });

  it('limit fault stops in the segmentation unit and never touches paging', () => {
    const t = simulate('limit-fault');
    const s = t.at(-1)!.state;
    expect(s.fault).toBe('limit');
    expect(s.linear).toBeNull();
    expect(s.dir).toBeNull();
    expect(s.accesses).toBe(1);
  });

  it('page fault comes after a passed limit check and after two memory accesses plus the GDT read', () => {
    const s = last('page-fault');
    expect(s.fault).toBe('pte');
    expect(s.effLimit).toBe(0xffffffff);
    expect(s.physical).toBeNull();
    expect(s.accesses).toBe(3);
  });

  it('every scenario ends in a step of a known phase and emits valid keys and marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const [i, step] of simulate(p.id).entries()) {
        if (i > 0) expect(PHASES).toContain(step.state.phase);
        expect(keys.has(step.narration.key)).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('the opening step is in no phase yet, and a PTE fault also highlights the PTE read', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      expect(t[0]!.state.phase, sc).toBeNull();
      expect(t[1]!.state.phase, sc).toBe('selector');
    }
    for (const sc of SCENARIOS) {
      const f = simulate(sc).find((s) => s.narration.key === 'step.pteFault');
      if (f) expect(f.marks).toEqual(['pte', 'pte-fault']);
    }
    expect(
      SCENARIOS.some((sc) => simulate(sc).some((s) => s.narration.key === 'step.pteFault')),
    ).toBe(true);
  });
});
