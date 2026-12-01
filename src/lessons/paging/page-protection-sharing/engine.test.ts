import { describe, expect, it } from 'vitest';
import {
  formatAccesses,
  frameOwners,
  LIMITS,
  normalize,
  parseAccesses,
  simulate,
  type ProtectionInput,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const outcomes = (input: ProtectionInput) =>
  simulate(input)
    .at(-1)!
    .state.results.map((r) => r.outcome);

const preset = (id: string) => PRESETS.find((p) => p.id === id)!.input;

describe('page-protection-sharing engine', () => {
  it('translates with the page table of the accessing process (B’s page 1 in frame 6 → 1580)', () => {
    const input = { ...preset('shared-code'), accesses: parseAccesses('B:R:300') };
    const last = simulate(input).at(-1)!.state;
    expect(last.stage).toBe('translated');
    expect(last.physical).toBe(6 * 256 + 44);
  });

  it('reports the right trap for each kind of violation, in check order', () => {
    expect(outcomes(preset('violations'))).toEqual([
      'denied', // A writes read-only code
      'denied', // A executes a data page
      'denied', // A writes a read-only page
      'fault', // A page 3 is invalid
      'range', // B page 2 ≥ PTLR 2
      'range', // A page 5 ≥ PTLR 4
    ]);
  });

  it('checks the PTLR before the valid bit, even if the stale entry beyond it is valid', () => {
    const input = preset('shared-code');
    input.A.table[5] = { valid: true, frame: 2, r: true, w: true, x: true };
    expect(outcomes({ ...input, accesses: parseAccesses('A:R:1300') })).toEqual(['range']);
  });

  it('a shared code page is the same frame for both processes; frames list both owners', () => {
    const owners = frameOwners(preset('shared-code'));
    expect(owners[1]).toEqual([
      { pid: 'A', page: 0 },
      { pid: 'B', page: 0 },
    ]);
    expect(outcomes(preset('shared-code'))).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
    const t = simulate(preset('shared-code'));
    const physical = t.at(-1)!.state.results.map((r) => r.physical);
    expect(physical[0]).toBe(256 + 20);
    expect(physical[1]).toBe(256 + 20);
  });

  it('shared writable memory: both processes reach the same physical byte', () => {
    const results = simulate(preset('shared-memory')).at(-1)!.state.results;
    expect(results[0]!.physical).toBe(3 * 256 + 14); // B writes 270
    expect(results[1]!.physical).toBe(3 * 256 + 14); // A reads 270
  });

  it('parses and formats access lists', () => {
    const list = parseAccesses('a:w:520, B R 0x1F; junk, A:Q:1');
    expect(list).toEqual([
      { pid: 'A', op: 'W', address: 520 },
      { pid: 'B', op: 'R', address: 31 },
    ]);
    expect(formatAccesses(list)).toBe('A:W:520, B:R:31');
  });

  it('normalizes garbage and never throws', () => {
    const n = normalize({
      A: { ptlr: 99, table: [] },
      B: { ptlr: NaN, table: [{ valid: true, frame: -4, r: true, w: false, x: false }] },
      accesses: Array.from({ length: 50 }, () => ({
        pid: 'A' as const,
        op: 'R' as const,
        address: 1e9,
      })),
    });
    expect(n.A.ptlr).toBe(LIMITS.maxPages);
    expect(n.A.table).toHaveLength(LIMITS.maxPages);
    expect(n.B.ptlr).toBe(0);
    expect(n.B.table[0]!.frame).toBe(0);
    expect(n.accesses).toHaveLength(LIMITS.maxAccesses);
    expect(n.accesses[0]!.address).toBe(LIMITS.maxAddress);
    expect(() =>
      simulate({ A: undefined as never, B: undefined as never, accesses: undefined as never }),
    ).not.toThrow();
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

  // L-paging-03: “makes a R access” / “a X access”
  it('names the access type without an article that clashes with R or X', () => {
    expect(strings.en['step.split']).not.toMatch(/\ba \{op\}/);
  });
});
