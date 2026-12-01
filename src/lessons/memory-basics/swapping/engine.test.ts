import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  LIMITS,
  MAX_OPS,
  QUANTUM_S,
  WS_PERCENT,
  formatOps,
  metrics,
  normalize,
  parseOps,
  roundS,
  simulate,
  type SwapInput,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const inp = (over: Partial<SwapInput>): SwapInput => ({
  ram: 100,
  rate: 25,
  sizes: [60, 50, 40],
  ops: parseOps('A, B, C, A, B, C'),
  mode: 'process',
  ...over,
});
const last = (over: Partial<SwapInput>) => simulate(inp(over)).at(-1)!.state;

describe('swapping', () => {
  it('everything fits: only the first loads, no evictions, and no swapping cost', () => {
    const s = last({ ram: 200 });
    expect(s.transfers).toBe(0);
    expect(s.swapped).toHaveLength(0);
    expect(s.movedMb).toBe(0);
    expect(s.time.load).toBe(150 / 25);
    expect(s.time.swap).toBe(0);
    expect(metrics(s).efficiency).toBe(1);
  });

  it('the classic round robin in 100 MB swaps constantly (LRU, whole processes)', () => {
    const s = last({});
    // 10 transfers in all, 3 of them the first loads of A, B and C (150 MB).
    expect(s.transfers).toBe(7);
    expect(s.movedMb).toBe(360);
    expect(s.time.cpu).toBe(6 * QUANTUM_S);
    expect(metrics(s).efficiency).toBeLessThan(0.5);
  });

  it('transfer time is size / rate', () => {
    const t = simulate(inp({ ram: 200, rate: 100, ops: parseOps('A') }));
    expect(t.find((x) => x.state.stage === 'load')!.narration.params).toMatchObject({
      mb: 60,
      t: 0.6,
    });
  });

  it('paged swapping moves much less data for the same schedule', () => {
    const proc = last({});
    const page = last({ mode: 'page' });
    expect(page.movedMb).toBeLessThan(proc.movedMb / 2);
    expect(metrics(page).efficiency).toBeGreaterThan(metrics(proc).efficiency);
    expect(WS_PERCENT).toBe(25);
  });

  it('a process larger than memory fails in process mode but runs in page mode', () => {
    const big = { sizes: [150, 30], ops: parseOps('A, B') };
    expect(simulate(inp(big)).map((x) => x.state.stage)).toContain('fail');
    expect(simulate(inp({ ...big, mode: 'page' })).map((x) => x.state.stage)).not.toContain('fail');
  });

  it('a resident process is a hit and becomes most recently used', () => {
    const t = simulate(inp({ ram: 200, ops: parseOps('A, B, A') }));
    expect(t.some((x) => x.narration.key === 'step.hit')).toBe(true);
    expect(t.at(-1)!.state.resident.map((r) => r.name)).toEqual(['B', 'A']);
  });

  it('never exceeds memory, never throws on the worst case', () => {
    const worst = inp({
      ram: 20,
      rate: 10,
      sizes: Array(6).fill(1000),
      ops: Array(MAX_OPS).fill('A'),
    });
    for (const mode of ['process', 'page'] as const)
      for (const step of simulate({ ...worst, mode })) {
        expect(step.state.resident.reduce((a, r) => a + r.mb, 0)).toBeLessThanOrEqual(
          step.state.ram,
        );
        expect(Number.isFinite(step.state.time.swap)).toBe(true);
      }
    const n = normalize({ ram: NaN, rate: -1, sizes: [], ops: ['Z', 'a'], mode: 'x' as never });
    expect(n.ram).toBe(LIMITS.ram[0]);
    expect(n.ops).toEqual(['A']);
  });

  it('ignores unknown processes and round-trips text', () => {
    expect(
      simulate(inp({ sizes: [10], ops: parseOps('A, B') })).map((x) => x.state.stage),
    ).toContain('ignored');
    expect(formatOps(parseOps('run A, b  C'))).toBe('A, B, C');
  });

  it('every preset in both modes emits valid keys and marks', () => {
    for (const p of PRESETS)
      for (const mode of ['process', 'page'] as const)
        for (const s of simulate({ ...p.input, mode })) {
          expect(strings.en).toHaveProperty(s.narration.key);
          for (const m of s.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
  });

  it('the swapped list never overlaps the resident set', () => {
    for (const step of simulate(inp({})))
      for (const r of step.state.resident) expect(step.state.swapped).not.toContain(r.name);
  });

  it('first loads then swap-ins, victims in LRU order', () => {
    const t = simulate(inp({}));
    const keys = t
      .map((x) => x.narration.key)
      .filter((k) => k === 'step.firstLoad' || k === 'step.swapIn');
    expect(keys).toEqual([
      'step.firstLoad',
      'step.firstLoad',
      'step.firstLoad',
      'step.swapIn',
      'step.swapIn',
      'step.swapIn',
    ]);
    const victims = t.filter((x) => x.state.stage === 'evict').map((x) => x.narration.params!.v);
    expect(victims).toEqual(['A', 'B', 'C', 'A']);
  });

  it('page-mode working set larger than memory uses the page-specific message', () => {
    const t = simulate(inp({ ram: 20, sizes: [1000], ops: parseOps('A'), mode: 'page' }));
    expect(t.map((x) => x.narration.key)).toContain('step.tooBigPage');
  });

  it('earlier snapshots stay unchanged and frozen', () => {
    const t = simulate(inp({}));
    const first = JSON.stringify(t[3]!.state);
    expect(JSON.stringify(t[3]!.state)).toBe(first);
    expect(Object.isFrozen(t[3]!.state)).toBe(true);
  });

  it('filters invalid operations before applying the cap', () => {
    const ops = [...Array(30).fill('Z'), 'A'];
    expect(normalize(inp({ ops })).ops).toEqual(['A']);
  });
  it('a request that cannot fit, or names no process, keeps no highlight and marks no code', () => {
    const big = simulate(inp({ sizes: [150, 30], ops: parseOps('B, A, B') }));
    const fail = big.find((st) => st.narration.key === 'step.tooBig')!;
    expect(fail.state.focus).toBeNull();
    const unknown = simulate(inp({ sizes: [60], ops: parseOps('A, B') }));
    const ign = unknown.find((st) => st.narration.key === 'step.noProcess')!;
    expect(ign.state.focus).toBeNull();
    expect(ign.marks).toEqual([]);
  });

  // L-memory-basics-07: each transfer was rounded before summing, so 3 × 50/30 s showed 5.001 s
  it('sums transfer times unrounded and rounds only what is shown', () => {
    const s = last({ ram: 100, rate: 30, sizes: [50, 50, 50], ops: parseOps('A B A C B A') });
    expect(roundS(s.time.load)).toBe(5);
    expect(roundS(s.time.swap)).toBe(8.333);
  });

  // L-memory-basics-06: the narration said the process thrashes, but the model refuses to run it
  it('says the model skips a working set larger than memory', () => {
    expect(strings.en['step.tooBigPage']).toMatch(/this model treats it as unable to run/);
    expect(strings['zh-TW']['step.tooBigPage']).toMatch(/本模型把它視為無法執行/);
  });
});
