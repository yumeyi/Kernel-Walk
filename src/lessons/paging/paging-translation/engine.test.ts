import { describe, expect, it } from 'vitest';
import {
  LIMITS,
  minOffsetBits,
  normalize,
  pageCount,
  parseAddresses,
  simulate,
  type PagingInput,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const CLASSIC: PagingInput = {
  logicalBits: 12,
  offsetBits: 10, // 1 KB pages
  frames: 8,
  table: [
    { valid: true, frame: 3 },
    { valid: true, frame: 4 },
    { valid: true, frame: 6 },
    { valid: false, frame: 0 },
  ],
  addresses: [2 * 1024 + 300],
};

describe('paging-translation engine', () => {
  it('translates (page 2, offset 300) with 1 KB pages and page 2 in frame 6 to 6444', () => {
    const t = simulate(CLASSIC);
    const last = t.at(-1)!.state;
    expect(last.stage).toBe('translated');
    expect(last.page).toBe(2);
    expect(last.offset).toBe(300);
    expect(last.physical).toBe(6444);
    expect(t.map((s) => s.state.stage)).toEqual(['idle', 'split', 'lookup', 'translated']);
  });

  it('page count follows the bit split', () => {
    expect(pageCount({ logicalBits: 16, offsetBits: 10 })).toBe(64 / 1); // 2^6 pages
    expect(pageCount(CLASSIC)).toBe(4);
  });

  it('invalid pages and out-of-range addresses trap', () => {
    const t = simulate({ ...CLASSIC, addresses: [3 * 1024 + 1, 1500, 5000] });
    expect(t.map((s) => s.state.stage)).toEqual([
      'idle',
      'split',
      'fault',
      'split',
      'lookup',
      'translated',
      'range',
    ]);
    expect(t.at(-1)!.state.results.map((r) => r.outcome)).toEqual(['fault', 'ok', 'range']);
  });

  it('first and last byte of every page map to the first and last byte of its frame', () => {
    const table = Array.from({ length: 16 }, (_, i) => ({ valid: true, frame: 15 - i }));
    const addresses: number[] = [];
    for (let p = 0; p < 12; p++) addresses.push(p * 16, p * 16 + 15);
    const t = simulate({ logicalBits: 8, offsetBits: 4, frames: 16, table, addresses });
    for (const r of t.at(-1)!.state.results) {
      const page = r.address >> 4;
      expect(r.physical).toBe((15 - page) * 16 + (r.address & 15));
    }
  });

  it('normalizes sizes so the table never exceeds 16 pages', () => {
    const n = normalize({
      logicalBits: 99,
      offsetBits: 0,
      frames: 99,
      table: [],
      addresses: [-5, 1e9],
    });
    expect(n.logicalBits).toBe(LIMITS.maxLogicalBits);
    expect(n.table).toHaveLength(LIMITS.maxPages);
    expect(n.frames).toBe(LIMITS.maxFrames);
    expect(n.addresses).toEqual([0, LIMITS.maxAddress]);
    expect(() =>
      simulate({ logicalBits: NaN, offsetBits: NaN, frames: NaN, table: [], addresses: [NaN] }),
    ).not.toThrow();
  });

  it('parses decimal and hexadecimal addresses', () => {
    expect(parseAddresses('2068, 0x1A4 17 zz -3')).toEqual([2068, 0x1a4, 17]);
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key)).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    }
  });
  it('the offset-bit input’s minimum is the one normalize() enforces', () => {
    for (let m = LIMITS.minLogicalBits; m <= LIMITS.maxLogicalBits; m++) {
      const lo = minOffsetBits(m);
      expect(normalize({ ...PRESETS[0]!.input, logicalBits: m, offsetBits: 1 }).offsetBits).toBe(
        lo,
      );
      expect(normalize({ ...PRESETS[0]!.input, logicalBits: m, offsetBits: lo }).offsetBits).toBe(
        lo,
      );
    }
    expect(strings.en['step.split']).not.toMatch(/\{pb\} bits|\{db\} bits/);
  });
});
