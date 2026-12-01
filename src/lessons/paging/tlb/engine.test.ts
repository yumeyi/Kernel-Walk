import { describe, expect, it } from 'vitest';
import {
  emat,
  formatRefs,
  LIMITS,
  metrics,
  normalize,
  parseRefs,
  parseRefsDetailed,
  simulate,
  type TlbInput,
} from './engine';
import { code } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';

const base: TlbInput = {
  entries: 4,
  policy: 'lru',
  mode: 'flush',
  tlbNs: 10,
  memNs: 80,
  refs: [],
};
const run = (refs: string, over: Partial<TlbInput> = {}) =>
  simulate({ ...base, ...over, refs: parseRefs(refs) });

describe('tlb engine', () => {
  it('EMAT matches the lesson example: 10 ns TLB, 80 ns memory', () => {
    expect(emat(0.75, 10, 80)).toBeCloseTo(110, 6);
    expect(emat(0.98, 10, 80)).toBeCloseTo(91.6, 6);
    expect(emat(1, 10, 80)).toBe(90);
    expect(emat(0, 10, 80)).toBe(170);
    expect(emat(5, 10, 80)).toBe(90); // clamped
  });

  it('measured average time equals the formula for the measured hit ratio', () => {
    const m = metrics(run('1 2 3 1 2 3 1 2 3 4 5 6 1'));
    expect(m.average).toBeCloseTo(emat(m.hitRatio, 10, 80), 9);
  });

  it('a loop that fits in the TLB hits after the first pass; one larger than it never does (LRU)', () => {
    const fit = metrics(run('1 2 3 4 1 2 3 4 1 2 3 4'));
    expect(fit.misses).toBe(4);
    expect(fit.hits).toBe(8);
    const big = metrics(run('1 2 3 4 5 1 2 3 4 5 1 2 3 4 5'));
    expect(big.hits).toBe(0); // classic LRU/FIFO sequential flooding
  });

  it('FIFO and LRU evict differently', () => {
    // 1 2 3 4, touch 1, then 5: LRU evicts 2, FIFO evicts 1
    const lru = run('1 2 3 4 1 5', { policy: 'lru' }).at(-1)!.state;
    const fifo = run('1 2 3 4 1 5', { policy: 'fifo' }).at(-1)!.state;
    expect(lru.evicted!.page).toBe(2);
    expect(fifo.evicted!.page).toBe(1);
  });

  it('without ASIDs a context switch flushes the TLB; with ASIDs entries survive', () => {
    const refs = 'A1 A2 B1 B2 A1 A2';
    const flush = metrics(run(refs, { mode: 'flush' }));
    const asid = metrics(run(refs, { mode: 'asid' }));
    expect(flush.hits).toBe(0);
    expect(flush.flushes).toBe(2);
    expect(asid.hits).toBe(2); // A1 A2 come back as hits
    expect(asid.flushes).toBe(0);
    // with ASIDs the same page number of another process is a different entry
    expect(metrics(run('A1 B1', { mode: 'asid' })).hits).toBe(0);
  });

  it('a flush step shows an empty TLB and no two steps share an entries array', () => {
    const trace = run('A1 A2 B1 B2 A1 A2');
    const flushes = trace.filter((s) => s.state.outcome === 'flush');
    expect(flushes).toHaveLength(2);
    for (const s of flushes) expect(s.state.entries.every((e) => e === null)).toBe(true);
    for (let i = 1; i < trace.length; i++) {
      expect(trace[i]!.state.entries).not.toBe(trace[i - 1]!.state.entries);
    }
  });

  it('the same input gains hits when only the mode changes to ASID', () => {
    const refs = 'A1 A2 A3 B1 B2 B3 A1 A2 A3 B1 B2 B3';
    const flush = metrics(run(refs, { entries: 6, mode: 'flush' }));
    const asid = metrics(run(refs, { entries: 6, mode: 'asid' }));
    expect(flush.hits).toBe(0);
    expect(asid.hits).toBe(6);
  });

  it('parses and formats references', () => {
    expect(parseRefs('A1 2 b3 x 4 E5')).toEqual([
      { pid: 0, page: 1 },
      { pid: 0, page: 2 },
      { pid: 1, page: 3 },
      { pid: 1, page: 4 },
    ]);
    expect(formatRefs(parseRefs('A1 2 B3'))).toBe('A1 2 B3');
    expect(parseRefsDetailed(' B5 x E5 100 -1 99 ')).toEqual({
      refs: [
        { pid: 1, page: 5 },
        { pid: 1, page: 99 },
      ],
      rejected: ['x', 'E5', '100', '-1'],
    });
  });

  it('never throws on extreme input and never reports NaN', () => {
    const wild = simulate({
      entries: 999,
      policy: 'lru',
      mode: 'asid',
      tlbNs: -5,
      memNs: NaN,
      refs: Array.from({ length: 500 }, (_, i) => ({ pid: i % 9, page: i * 13 })),
    });
    const m = metrics(wild);
    expect(m.refs).toBe(LIMITS.maxRefs);
    expect(Number.isFinite(m.average)).toBe(true);
    expect(normalize({ ...base, entries: 0 }).entries).toBe(1);
    const empty = metrics(run(''));
    expect(empty.average).toBe(0);
    expect(empty.hitRatio).toBe(0);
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
});
