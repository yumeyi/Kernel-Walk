import { describe, expect, it } from 'vitest';
import { linesFor } from '@/engine/code';
import { code } from './code';
import { CONFIGS, SCENARIOS, simulate, splitAddress, tableFrame } from './engine';
import { strings } from './strings';

describe('hierarchical page-table walk', () => {
  it('splits the 32-bit address 0x08049F2C into 10 + 10 + 12 bits', () => {
    const { indexes, offset } = splitAddress(CONFIGS['two-level']);
    expect(indexes).toEqual([32, 73]);
    expect(offset).toBe(0xf2c);
  });

  it('x86-64: nine bits per level, page offset 12', () => {
    const { indexes, offset } = splitAddress(CONFIGS['four-level']);
    expect(indexes).toEqual([254, 233, 225, 24]);
    expect(offset).toBe(0xb40);
  });

  it('five-level paging adds a top index of 3 and keeps the lower four', () => {
    const four = splitAddress(CONFIGS['four-level']);
    const five = splitAddress(CONFIGS['five-level']);
    expect(five.indexes[0]).toBe(3);
    expect(five.indexes.slice(1)).toEqual(four.indexes);
  });

  it('field widths always add up to the virtual-address width', () => {
    for (const sc of SCENARIOS) {
      const c = CONFIGS[sc];
      const sum = c.levels.reduce((n, l) => n + l.bits, 0) + c.offsetBits;
      expect(sum, sc).toBe(c.vaBits);
    }
  });

  it('costs one memory access per level plus one for the data', () => {
    for (const sc of ['two-level', 'four-level', 'five-level', 'huge'] as const) {
      const last = simulate(sc).at(-1)!.state;
      expect(last.accesses, sc).toBe(CONFIGS[sc].levels.length + 1);
    }
  });

  it('reconstructs the physical address from frame base and offset', () => {
    const last = simulate('four-level').at(-1)!.state;
    expect(last.pa).toBe('0x5A3C0B40');
    expect(simulate('two-level').at(-1)!.state.pa).toBe('0x5A3C0F2C');
    // 2 MB huge page: 21-bit offset 0x018B40 added to a 2 MB aligned base
    expect(simulate('huge').at(-1)!.state.pa).toBe('0x12418B40');
  });

  it('the fault scenario stops at the missing entry after three reads', () => {
    const trace = simulate('fault');
    const last = trace.at(-1)!.state;
    expect(last.phase).toBe('fault');
    expect(last.accesses).toBe(3);
    expect(last.pa).toBeNull();
    expect(last.rows.at(-1)!.kind).toBe('absent');
  });

  it('table frames are deterministic and distinct per path', () => {
    expect(tableFrame(0, [1])).toBe(tableFrame(0, [1]));
    expect(tableFrame(0, [1])).not.toBe(tableFrame(0, [2]));
  });

  for (const sc of SCENARIOS) {
    it(`${sc}: valid marks and narration keys on every step; access count never decreases`, () => {
      const trace = simulate(sc);
      let prev = 0;
      for (const s of trace) {
        expect(s.marks?.length).toBeGreaterThan(0);
        for (const m of s.marks ?? [])
          expect(linesFor(code, [m]).length, `unknown mark "${m}"`).toBeGreaterThan(0);
        expect(strings.en[s.narration.key], s.narration.key).toBeTruthy();
        expect(strings['zh-TW'][s.narration.key], s.narration.key).toBeTruthy();
        expect(s.state.accesses).toBeGreaterThanOrEqual(prev);
        prev = s.state.accesses;
      }
    });
  }

  it('entry addresses use the PTE size of the scenario', () => {
    // root frame 0x100 -> table at 0x100000; PD index 32 * 4 B = 0x80
    expect(simulate('two-level')[1]!.state.rows[0]!.entryAddr).toBe('0x100080');
    // x86-64: PML4 index 254 * 8 B = 0x7F0
    expect(simulate('four-level')[1]!.state.rows[0]!.entryAddr).toBe('0x1007F0');
  });

  it('the huge-page address is cut like a 4 KB page until the PS entry is read', () => {
    const trace = simulate('huge');
    expect(trace[0]!.state.fields.map((f) => f.bits)).toEqual([9, 9, 9, 9, 12]);
    expect(trace.at(-1)!.state.fields.map((f) => f.bits)).toEqual([9, 9, 9, 21]);
  });
});
