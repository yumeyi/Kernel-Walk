import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { CODE } from './code';
import {
  chainsFor,
  cost,
  hash,
  LIMITS,
  levelsFor,
  METHODS,
  normalize,
  simulate,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const inp = (method: Input['method'], n: number, k: number): Input => ({ method, n, k });

describe('directory implementation', () => {
  it('linear: cost is the position of the entry, a miss scans everything', () => {
    expect(simulate(inp('linear', 64, 48)).at(-1)!.state.compares).toBe(48);
    expect(simulate(inp('linear', 64, 48)).at(-1)!.state.reads).toBe(3);
    expect(simulate(inp('linear', 256, 0)).at(-1)!.state.compares).toBe(256);
  });
  it('hash: chain lengths add up to n and one block is read', () => {
    for (const n of [1, 7, 64, 256]) expect(chainsFor(n).reduce((a, b) => a + b, 0)).toBe(n);
    expect(simulate(inp('hash', 256, 100)).at(-1)!.state.reads).toBe(1);
    expect(hash('f1')).toBe(hash('f1'));
  });
  it('btree: height is ceil(log_fanout) and reads equal the height', () => {
    expect(levelsFor(8)).toEqual([1]);
    expect(levelsFor(64)).toEqual([1, 8]);
    expect(levelsFor(256)).toEqual([1, 4, 32]);
    expect(simulate(inp('btree', 256, 10)).at(-1)!.state.reads).toBe(3);
    // A miss sorts after every name, so each level highlights its rightmost node.
    const miss = simulate(inp('btree', 256, 0)).filter(
      (x) =>
        x.narration.key.startsWith('btree.') &&
        x.narration.key !== 'btree.miss' &&
        x.narration.key !== 'btree.init',
    );
    expect(miss.map((x) => x.state.focus!.b)).toEqual([0, 3, 31]);
  });
  it('trace cost matches the closed form for every method, size and target', () => {
    for (const n of [1, 9, 64, 200, 256])
      for (const k of [0, 1, Math.ceil(n / 2), n])
        for (const m of METHODS) {
          const i = inp(m, n, k);
          const last = simulate(i).at(-1)!.state;
          expect(last.compares, JSON.stringify(i)).toBe(cost(i)[m].compares);
          expect(last.reads, JSON.stringify(i)).toBe(cost(i)[m].reads);
          expect(last.found).toBe(k !== 0);
        }
  });
  it('clamps input and keeps the trace bounded at the worst case', () => {
    expect(normalize(inp('linear', 99999, -4))).toEqual(inp('linear', LIMITS.maxN, 0));
    expect(simulate(inp('linear', LIMITS.maxN, 0)).length).toBeLessThanOrEqual(LIMITS.maxN + 3);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const m of METHODS)
        for (const step of simulate(inp(m, p.n, p.k))) {
          expect(keys.has(step.narration.key), `${m}:${step.narration.key}`).toBe(true);
          for (const mk of step.marks ?? []) expect(CODE[m].marks[mk], `${m}:${mk}`).toBeDefined();
        }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    for (const m of METHODS) {
      const hit = simulate(inp(m, 256, 5));
      const miss = simulate(inp(m, 256, 0));
      expect(unusedMarks(CODE[m], [hit, miss]), m).toEqual([]);
      expect(hit.at(-1)!.marks).toEqual(['found']);
      expect(miss.at(-1)!.marks).toEqual(['miss']);
    }
  });
  it('a miss ends with no entry highlighted', () => {
    for (const m of METHODS) {
      const end = simulate(inp(m, 256, 0)).at(-1)!;
      expect(end.narration.key).toBe(`${m}.miss`);
      expect(end.state.focus, m).toBeNull();
    }
  });
});

describe('Fix4 directory-implementation findings', () => {
  it('dirbtree.c searches each node by binary search, matching the ~3 comparisons per level (M-fs-implementation-02)', () => {
    const src = CODE.btree.code;
    expect(src).not.toMatch(/i\+\+/);
    expect(src).toMatch(/mid = \(lo \+ hi/);
  });

  it('a miss keeps what was compared shaded; nothing stays current (L-fs-implementation-05)', () => {
    for (const method of METHODS) {
      const t = simulate({ method, n: 256, k: 0 });
      const end = t.at(-1)!.state;
      expect(end.focus).toBeNull();
      expect(end.scanned, method).not.toBeNull();
    }
    const lin = simulate({ method: 'linear', n: 256, k: 0 }).at(-1)!.state;
    expect(lin.scanned).toEqual({ kind: 'entry', a: 257 });
    expect(simulate({ method: 'linear', n: 8, k: 3 }).at(-1)!.state.scanned).toBeNull();
  });

  it('the method has one name: B+ tree (L-fs-implementation-06, name part)', () => {
    expect(strings.en['method.btree']).toBe('B+ tree');
    expect(strings['zh-TW']['method.btree']).toBe('B+ 樹');
    expect(strings['zh-TW']['btree.init']).not.toContain('B+ tree');
  });

  it('zh uses the glossary term 桶 for bucket (L-fs-implementation-06)', () => {
    for (const [k, v] of Object.entries(strings['zh-TW']))
      expect(v.replace(/\{\w+\}/g, ''), k).not.toMatch(/bucket/i);
  });

  it('the result step counts with n: comparisons, or node reads for a B+ tree (phase 4 plural)', () => {
    const end = (m: Parameters<typeof inp>[0], n: number, k: number) =>
      simulate(inp(m, n, k)).at(-1)!.narration;
    expect(end('linear', 64, 1)).toMatchObject({ key: 'linear.found', params: { n: 1 } });
    expect(end('linear', 64, 48).params).toMatchObject({ n: 48, reads: 3 });
    const bt = end('btree', 64, 5);
    expect(bt.params?.n).toBe(bt.params?.reads);
    expect(strings.en['linear.found.one']).not.toMatch(/\{n\}/);
  });

  it('the narration does not promise short chains: djb2 spreads f1…fn unevenly (S-fs-implementation-02)', () => {
    const c64 = chainsFor(64);
    expect(c64.filter((x) => x === 0)).toHaveLength(9);
    expect(Math.max(...c64)).toBe(6);
    const c65 = chainsFor(65);
    expect(c65.filter((x) => x === 0)).toHaveLength(23);
    expect(Math.max(...c65)).toBe(7);
    for (const loc of ['en', 'zh-TW'] as const)
      expect(strings[loc]['hash.init']).not.toMatch(/each a short chain|每個桶是一條很短/);
  });
});

describe('Fix16 directory-implementation findings', () => {
  it('L-U22-05: the B+ tree keeps one node per level it read, not the whole level', () => {
    for (const p of PRESETS) {
      const t = simulate({ n: p.n, k: p.k, method: 'btree' });
      for (const st of t) {
        const { path, levels, focus } = st.state;
        expect(path.length).toBeLessThanOrEqual(levels.length);
        path.forEach((node, i) => expect(node).toBeLessThan(levels[i]!));
        // one node per level read so far
        if (focus?.kind === 'node') expect(path.length).toBe(focus.a + 1);
      }
      expect(t.at(-1)!.state.path).toHaveLength(t.at(-1)!.state.levels.length);
    }
  });

  it('S-U22-01: a hash miss on an empty bucket says no comparison was needed', () => {
    const t = simulate({ method: 'hash', n: 1, k: 0 });
    expect(t.at(-1)!.state.compares).toBe(0);
    expect(t.at(-1)!.narration).toMatchObject({ key: 'hash.missEmpty', params: { bucket: 3 } });
    // a bucket with a chain still reads the whole chain
    for (let n = 1; n <= 256; n++) {
      const end = simulate({ method: 'hash', n, k: 0 }).at(-1)!;
      expect(end.narration.key).toBe(end.state.compares === 0 ? 'hash.missEmpty' : 'hash.miss');
    }
  });
});
