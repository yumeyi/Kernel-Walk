import { describe, expect, it } from 'vitest';
import { CODE } from './code';
import {
  DISK_BLOCKS,
  LIMITS,
  METHODS,
  bitmapBytes,
  cost,
  freeList,
  groups,
  normalize,
  runs,
  simulate,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const base = PRESETS[0]!;
const run = (method: Input['method'], used = base.used, n = base.n) =>
  simulate({ method, used, n }).at(-1)!.state;

describe('free-space management', () => {
  it('presets are well-formed disks', () => {
    for (const p of PRESETS) expect(p.used).toHaveLength(DISK_BLOCKS);
  });
  it('all four structures allocate exactly the same first-n free blocks', () => {
    for (const p of PRESETS) {
      const expected = freeList(p.used).slice(0, p.n);
      for (const m of METHODS) expect(run(m, p.used, p.n).taken, `${p.id}:${m}`).toEqual(expected);
    }
  });
  it('helpers: runs and groups partition the free list', () => {
    const u = base.used;
    expect(runs(u).reduce((a, r) => a + r.len, 0)).toBe(freeList(u).length);
    expect(groups(u).flat()).toEqual(freeList(u));
  });
  it('costs match hand counts on a simple disk', () => {
    // blocks 0–9 used, rest free; allocate 12 → blocks 10..21
    const used = Array.from({ length: DISK_BLOCKS }, (_, i) => i < 10);
    expect(run('bitvector', used, 12).cost).toBe(3); // bytes 1, 2 (partly) — byte 0 is full? 0–7 full, byte1 has 8,9 used
    expect(run('linked', used, 12).cost).toBe(12);
    expect(run('grouping', used, 12).cost).toBe(3);
    expect(run('counting', used, 12).cost).toBe(1);
  });
  it('a full disk fails gracefully without throwing', () => {
    const full = Array.from({ length: DISK_BLOCKS }, () => true);
    for (const m of METHODS) {
      const s = run(m, full, 5);
      expect(s.failed).toBe(true);
      expect(s.taken).toEqual([]);
    }
    expect(cost({ method: 'linked', used: full, n: 3 }).linked).toBe(0);
  });
  it('normalizes input and bitmap size maths', () => {
    expect(normalize({ method: 'linked', used: [], n: 1e9 }).n).toBe(LIMITS.maxRequest);
    expect(normalize({ method: 'linked', used: [], n: NaN }).used).toHaveLength(DISK_BLOCKS);
    expect(bitmapBytes(2n ** 40n, 4096n)).toBe(2n ** 25n); // 1 TiB / 4 KiB / 8 = 32 MiB
    expect(bitmapBytes(16n * 2n ** 40n, 4096n)).toBe(512n * 2n ** 20n); // the prose and quiz case
    expect(bitmapBytes(1n, 4096n)).toBe(1n);
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const m of METHODS)
        for (const step of simulate({ method: m, used: p.used, n: p.n })) {
          expect(keys.has(step.narration.key), `${m}:${step.narration.key}`).toBe(true);
          for (const mk of step.marks ?? []) expect(CODE[m].marks[mk], `${m}:${mk}`).toBeDefined();
        }
  });
  it('a failed free-list allocation highlights return -1, not the success return', () => {
    const p = PRESETS.find((x) => x.id === 'nearly-full')!;
    const end = simulate({ method: 'linked', used: p.used, n: p.n }).at(-1)!;
    expect(end.narration.key).toBe('step.fail');
    expect(end.marks).toEqual(['fail']);
    expect(CODE.linked.code.split('\n')[CODE.linked.marks.fail![0]! - 1]).toContain('return -1');
    // `{n} blocks` always counts the blocks the sentence is about (phase 4 plural): the
    // allocated total on success, the blocks found in one byte / group / run while scanning
    for (const pr of PRESETS)
      for (const m of ['bitvector', 'linked', 'grouping', 'counting'] as const)
        for (const st of simulate({ method: m, used: pr.used, n: pr.n })) {
          const k = st.narration.key;
          if (!/\{n\} (free )?blocks/.test(strings.en[k])) continue;
          const n = st.narration.params?.n;
          if (k === 'step.done') expect(n, `${pr.id} ${m}`).toBe(st.state.taken.length);
          else if (k !== 'bitvector.init' && k !== 'linked.init' && k !== 'grouping.init')
            expect(n, `${pr.id} ${m} ${k}`).toBeGreaterThan(0);
        }
  });
});
