import { describe, expect, it } from 'vitest';
import { LIMITS, MEMORY, normalize, parseAccesses, simulate, type SegInput } from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.input;
const results = (i: SegInput) => simulate(i).at(-1)!.state.results;

describe('segmentation engine', () => {
  it('first example: (2, 75) → 5275, (3, 1040) → 4640, (0, 815) traps', () => {
    const r = results(preset('classic'));
    // (4, 799) is the last legal offset of segment 4 (limit 800)
    expect(r.map((x) => x.physical)).toEqual([5275, 4640, null, 7399, null]);
    expect(r.map((x) => x.outcome)).toEqual(['ok', 'ok', 'limit', 'ok', 'range']);
  });

  it('offset equal to the limit traps, limit − 1 does not', () => {
    expect(results(preset('boundary')).map((x) => x.outcome)).toEqual(['ok', 'ok', 'limit']);
    expect(results(preset('boundary'))[1]!.physical).toBe(115);
  });

  it('shared segment: both processes reach the same physical byte, private segments differ', () => {
    const r = results(preset('shared'));
    expect(r[0]!.physical).toBe(1100);
    expect(r[1]!.physical).toBe(1100);
    expect(r[2]!.physical).not.toBe(r[3]!.physical);
  });

  it('a process with an empty table traps every access with a range error', () => {
    const r = results({ A: [], B: [], accesses: parseAccesses('A:0:0, B:0:0') });
    expect(r.map((x) => x.outcome)).toEqual(['range', 'range']);
  });

  it('keeps segments inside physical memory and never throws', () => {
    const n = normalize({
      A: Array.from({ length: 20 }, () => ({ base: 1e9, limit: 1e9 })),
      B: [{ base: -5, limit: NaN }],
      accesses: Array.from({ length: 50 }, () => ({ pid: 'A' as const, seg: 1e6, offset: 1e9 })),
    });
    expect(n.A).toHaveLength(LIMITS.maxSegments);
    for (const s of [...n.A, ...n.B]) expect(s.base + s.limit).toBeLessThanOrEqual(MEMORY);
    expect(n.accesses).toHaveLength(LIMITS.maxAccesses);
    expect(() => simulate(n)).not.toThrow();
    expect(() => simulate(undefined as never)).not.toThrow();
  });

  it('parses accesses', () => {
    expect(parseAccesses('a:2:53, B 0 0x10, junk, A:1')).toEqual([
      { pid: 'A', seg: 2, offset: 53 },
      { pid: 'B', seg: 0, offset: 16 },
    ]);
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key)).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
});
