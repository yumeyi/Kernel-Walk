import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  BLOCKS,
  LOGICAL,
  MAX_OPS,
  PHYSICAL,
  formatOps,
  normalize,
  parseOps,
  simulate,
  writeAmplification,
  type SsdInput,
  type SsdState,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const fill = 'w0 w1 w2 w3 w4 w5 w6 w7 w8 w9 w10 w11';
const run = (ops: string, wear = true) => simulate({ wear, ops: parseOps(ops) });
const last = (ops: string, wear = true): SsdState => run(ops, wear).at(-1)!.state;

describe('flash translation layer', () => {
  it('an overwrite goes to a new page and invalidates the old one', () => {
    const s = last('w0 w0');
    expect(s.pages[0]).toMatchObject({ kind: 'invalid', lpn: 0 });
    expect(s.map[0]).toBe(1);
    expect(s.pages[1]).toMatchObject({ kind: 'valid', lpn: 0 });
    expect(s.stats.programs).toBe(2);
  });

  it('without overwrites there is no garbage collection and write amplification is 1', () => {
    const s = last(fill);
    expect(s.stats.gcRuns).toBe(0);
    expect(writeAmplification(s)).toBe(1);
  });

  it('overwriting a full drive triggers GC: copies add flash writes and blocks get erased', () => {
    const s = last(`${fill} w0 w1 w0 w1 w0 w1 w0 w1`);
    expect(s.stats.gcRuns).toBeGreaterThan(0);
    expect(s.stats.erases).toBe(s.stats.gcRuns);
    expect(writeAmplification(s)).toBeGreaterThan(1);
  });

  it('TRIM reduces write amplification for the same host writes', () => {
    const plain = last(`${fill} w0 w1 w0 w1 w0 w1 w0 w1`);
    const trimmed = last(`${fill} t4 t5 t6 t7 w0 w1 w0 w1 w0 w1 w0 w1`);
    expect(writeAmplification(trimmed)).toBeLessThan(writeAmplification(plain));
  });

  it('wear leveling narrows the spread of erase counts', () => {
    const spread = (s: SsdState) => Math.max(...s.erases) - Math.min(...s.erases);
    const ops = `${fill} ${'w0 w1 '.repeat(12)}`;
    expect(spread(last(ops, true))).toBeLessThan(spread(last(ops, false)));
  });

  it('reads and trims of unmapped pages are ignored', () => {
    const st = run('r3 t3').map((x) => x.state.stage);
    expect(st.filter((x) => x === 'ignored')).toHaveLength(2);
  });

  it('keeps its invariants over random scripts (mapping consistent, valid pages unique, no overflow)', () => {
    let seed = 99;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    for (let k = 0; k < 60; k++) {
      const ops = Array.from({ length: MAX_OPS }, () => {
        const c = rnd(10);
        const l = rnd(LOGICAL);
        return c < 7 ? `w${l}` : c < 9 ? `t${l}` : `r${l}`;
      }).join(' ');
      const writes = ops.split(' ').filter((o) => o[0] === 'w').length;
      for (const wear of [true, false])
        for (const step of run(ops, wear)) {
          const s = step.state;
          expect(s.pages).toHaveLength(PHYSICAL);
          const seen = new Set<number>();
          s.map.forEach((p, lpn) => {
            if (p !== null) {
              expect(s.pages[p]).toMatchObject({ kind: 'valid', lpn });
              expect(seen.has(p)).toBe(false);
              seen.add(p);
            }
          });
          expect(s.pages.filter((p) => p.kind === 'valid')).toHaveLength(seen.size);
          expect(s.stats.programs).toBeGreaterThanOrEqual(s.stats.hostWrites);
          expect(s.stats.hostWrites).toBeLessThanOrEqual(writes);
          expect(s.stats.erases).toBe(s.erases.reduce((a, b) => a + b, 0));
          expect(s.active).toBeLessThan(BLOCKS);
        }
    }
  });

  it('no host write is lost: hostWrites equals the number of write operations', () => {
    const s = last(`${fill} ${'w0 w1 '.repeat(14)}`);
    expect(s.stats.hostWrites).toBe(12 + 28);
  });

  it('the overwrite request step already shows the old copy as invalid', () => {
    const t = run('w0 w0');
    const step = t.find((x) => x.narration.key === 'step.writeOver')!;
    expect(step.state.pages[step.state.focus!]!.kind).toBe('invalid');
  });

  it('is total on garbage input and round-trips text', () => {
    expect(() =>
      simulate({ wear: true, ops: [null, { kind: 'write', lpn: NaN }, { kind: 'x' }] as never }),
    ).not.toThrow();
    expect(
      normalize({ wear: true, ops: Array(100).fill({ kind: 'write', lpn: 1 }) } as SsdInput).ops,
    ).toHaveLength(MAX_OPS);
    expect(formatOps(parseOps('write3 r4, t:5 w 6'))).toBe('w3 r4 t5 w6');
    // The long forms with a space, as the docstring promises.
    expect(formatOps(parseOps('write 3, read 2; trim 1'))).toBe('w3 r2 t1');
    expect(formatOps(parseOps('rewrite 3 wx 2 w'))).toBe('');
  });

  it('every preset emits valid strings keys and code marks', () => {
    for (const p of PRESETS)
      for (const s of simulate(p.input)) {
        expect(strings.en).toHaveProperty(s.narration.key);
        for (const m of s.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('counts that can be 1 are worded without a plural noun after them', () => {
    for (const v of Object.values(strings.en))
      expect(v).not.toMatch(/\{e\} times|\{dead\} invalid pages/);
  });
});

describe('code highlight follows the branch taken (Fix4 M-mass-storage-02, L-mass-storage-08)', () => {
  const branchMarks = (wear: boolean) => {
    const seen = { gcLevel: 0, gcGreedy: 0 };
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 1103515245 + 12345) % 2 ** 31) % n;
    const inputs = [
      ...PRESETS.map((p) => p.input.ops),
      ...Array.from({ length: 200 }, () =>
        Array.from({ length: 40 }, () => {
          const r = rnd(10);
          const lpn = rnd(LOGICAL);
          return r < 7
            ? { kind: 'write' as const, lpn }
            : r < 9
              ? { kind: 'trim' as const, lpn }
              : { kind: 'read' as const, lpn };
        }),
      ),
    ];
    for (const ops of inputs) {
      for (const s of simulate(normalize({ wear, ops }))) {
        const marks = s.marks ?? [];
        const key = s.narration.key;
        if (key === 'step.gcStart') expect(marks).toEqual(['gc', 'gc-greedy']);
        if (key === 'step.gcLevel' || key === 'step.gcLevelSame')
          expect(marks).toEqual(['gc', 'gc-level']);
        if (key === 'step.newBlock')
          expect(marks).toEqual(['newblock', wear ? 'newblock-level' : 'newblock-first']);
        if (key === 'step.readNone') expect(marks).toEqual(['read-none']);
        if (key === 'step.trimNone') expect(marks).toEqual(['trim-none']);
        if (marks.includes('gc-level')) seen.gcLevel++;
        if (marks.includes('gc-greedy')) seen.gcGreedy++;
      }
    }
    return seen;
  };

  it('without wear leveling GC never highlights the wear-leveling branch', () => {
    const seen = branchMarks(false);
    expect(seen.gcLevel).toBe(0);
    expect(seen.gcGreedy).toBeGreaterThan(0);
  });

  it('with wear leveling both GC branches occur and match the narration', () => {
    const seen = branchMarks(true);
    expect(seen.gcLevel).toBeGreaterThan(0);
    expect(seen.gcGreedy).toBeGreaterThan(0);
  });
});
