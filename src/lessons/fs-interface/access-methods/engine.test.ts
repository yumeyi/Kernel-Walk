import { describe, expect, it } from 'vitest';
import { CODE } from './code';
import { cost, LIMITS, METHODS, normalize, simulate, type Input } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

const inp = (method: Input['method'], n: number, b: number, k: number): Input => ({
  method,
  n,
  b,
  k,
});

describe('access methods', () => {
  it('sequential reads every block up to the target; direct reads one', () => {
    // 100 records, 4 per block, record 75 → block 18 → 19 reads
    const seq = simulate(inp('sequential', 100, 4, 75)).at(-1)!.state;
    expect(seq.reads).toBe(19);
    expect(seq.readData).toEqual(Array.from({ length: 19 }, (_, i) => i));
    expect(simulate(inp('direct', 100, 4, 75)).at(-1)!.state.reads).toBe(1);
  });

  it('indexed access binary-searches the index then reads one data block', () => {
    // 512 records, 1 per block → 512 data blocks, 64 index blocks → at most 7 probes + 1
    for (const k of [1, 2, 100, 255, 256, 511, 512]) {
      const t = simulate(inp('indexed', 512, 1, k)).at(-1)!.state;
      expect(t.reads).toBeLessThanOrEqual(7 + 1);
      expect(t.readData).toEqual([k - 1]);
      expect(t.found).toBe(true);
    }
  });

  it('trace cost matches the closed-form cost for every method and record', () => {
    for (const n of [1, 7, 100])
      for (const b of [1, 3, 16])
        for (let k = 1; k <= n; k += 3)
          for (const m of METHODS) {
            const i = inp(m, n, b, k);
            expect(simulate(i).at(-1)!.state.reads, JSON.stringify(i)).toBe(cost(i)[m]);
          }
  });

  it('clamps out-of-range input and stays bounded at the worst-case LIMITS', () => {
    expect(normalize(inp('direct', 99999, 0, -5))).toEqual(inp('direct', LIMITS.maxN, 1, 1));
    expect(normalize(inp('direct', NaN, NaN, NaN))).toEqual(inp('direct', 1, 1, 1));
    const worst = simulate(inp('sequential', LIMITS.maxN, 1, LIMITS.maxN));
    expect(worst.length).toBeLessThanOrEqual(LIMITS.maxN + 3);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const m of METHODS)
        for (const step of simulate(inp(m, p.n, p.b, p.k))) {
          expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
          for (const mk of step.marks ?? []) expect(CODE[m].marks[mk], `${m}:${mk}`).toBeDefined();
        }
  });
  it('the found summary marks no block as being read', () => {
    for (const p of PRESETS)
      for (const m of METHODS) {
        const end = simulate(inp(m, p.n, p.b, p.k)).at(-1)!;
        expect(end.state.found, `${p.id}/${m}`).toBe(true);
        expect(end.state.current, `${p.id}/${m}`).toBeNull();
      }
  });
});

describe('Fix4 access-methods findings', () => {
  it('the tip does not claim the indexed cost grows logarithmically with k (M-fs-interface-04)', () => {
    // n = 100, b = 4: the indexed cost goes 3, 2, 3, 4 as k grows, so it does not grow with k
    const costs = Array.from(
      { length: 100 },
      (_, i) => cost(inp('indexed', 100, 4, i + 1)).indexed,
    );
    expect(costs.some((c, i) => i > 0 && c < costs[i - 1]!)).toBe(true);
    // it does grow with the file size
    expect(cost(inp('indexed', 512, 1, 512)).indexed).toBeGreaterThan(
      cost(inp('indexed', 8, 1, 8)).indexed,
    );
    expect(contentEn).not.toMatch(/indexed grows only logarithmically/);
    expect(contentZh).not.toMatch(/索引存取只以對數增加/);
  });

  it('zh does not call a 0-based slot an ordinal position (L-fs-interface-05)', () => {
    expect(strings['zh-TW']['dir.compute']).not.toMatch(/第 \{off\} 個/);
  });
});
