import { describe, expect, it } from 'vitest';
import { code } from './code';
import convEn from './conventions.en.mdx?raw';
import {
  FILE_BLOCKS,
  LEAVES,
  LIMITS,
  cowInUse,
  isLive,
  liveCount,
  reachableIds,
  simulate,
  writeAmplification,
  type Action,
  type CowState,
  type LfsState,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const w = (target: string): Action => ({ kind: 'write', target });
const cow = (a: Action[]) => simulate(a, 'cow').at(-1)!.state as CowState;
const lfs = (a: Action[]) => simulate(a, 'lfs').at(-1)!.state as LfsState;

describe('copy-on-write tree', () => {
  it('an update copies leaf + parent + root and frees the old path when nothing else references it', () => {
    const s = cow([w('a1')]);
    expect(s.written).toBe(7 + 3);
    expect(cowInUse(s)).toBe(7); // old path freed immediately
    expect(s.live).not.toBe(1);
  });
  it('snapshots are free and keep the old path alive; dropping them frees it', () => {
    const snap = cow([{ kind: 'snapshot' }]);
    expect(snap.written).toBe(7);
    expect(cowInUse(snap)).toBe(7);
    const after = cow([{ kind: 'snapshot' }, w('a1')]);
    expect(cowInUse(after)).toBe(10); // 7 old + 3 new
    const dropped = cow([{ kind: 'snapshot' }, w('a1'), { kind: 'drop', snap: 1 }]);
    expect(cowInUse(dropped)).toBe(7);
    expect(
      simulate([{ kind: 'snapshot' }, w('a1'), { kind: 'drop', snap: 1 }], 'cow').at(-1)!.narration
        .params!.freed,
    ).toBe(3);
  });
  it('unmodified subtrees are shared between the live tree and a snapshot', () => {
    const s = cow([{ kind: 'snapshot' }, w('a1')]);
    const snapRoot = s.snapshots[0]!.root;
    // B (id 3) is reachable from both roots
    expect(s.blocks[snapRoot]!.children).toContain(3);
    expect(s.blocks[s.live]!.children).toContain(3);
    expect(reachableIds(s).size).toBe(cowInUse(s)); // no leaks
  });
  it('rejects bad input without changing state', () => {
    const base = cow([]);
    expect(cow([w('zzz')]).live).toBe(base.live);
    expect(cow([{ kind: 'drop', snap: 9 }]).written).toBe(7);
    const many = cow(Array.from({ length: 10 }, () => ({ kind: 'snapshot' as const })));
    expect(many.snapshots).toHaveLength(LIMITS.maxSnapshots);
  });
});

describe('log-structured file system', () => {
  it('a rewrite appends to the head and leaves a dead block behind', () => {
    const s = lfs([w('f1.0')]);
    expect(s.userWrites).toBe(9);
    expect(isLive(s, 2, 0)).toBe(true);
    expect(isLive(s, 0, 0)).toBe(false);
    expect(liveCount(s, 0)).toBe(3);
  });
  it('the cleaner copies live blocks and frees the victim; fully dead segments are free to clean', () => {
    const rewriteSeg0 = [w('f1.0'), w('f1.1'), w('f2.0'), w('f2.1')];
    const t = simulate([...rewriteSeg0, { kind: 'clean' }], 'lfs');
    expect(t.at(-1)!.narration.key).toBe('lfs.cleanFree');
    const s = t.at(-1)!.state as LfsState;
    expect(s.segments[0]!.every((x) => x === null)).toBe(true);
    expect(s.totalWrites).toBe(s.userWrites); // no copying needed
  });
  it('copying live blocks raises write amplification', () => {
    const s = lfs([w('f1.0'), { kind: 'clean' }]); // segment 0: 3 live blocks to copy
    expect(s.totalWrites).toBeGreaterThan(s.userWrites);
    expect(writeAmplification(s)).toBeGreaterThan(1);
  });
  it('a full log refuses writes and a nearly full disk cannot be cleaned', () => {
    const fill: Action[] = Array.from({ length: 16 }, (_, i) => w(FILE_BLOCKS[i % 8]!));
    const full = simulate(fill, 'lfs');
    expect(full.at(-1)!.narration.key).toBe('lfs.write');
    const over = simulate([...fill, w('f1.0')], 'lfs');
    expect(over.at(-1)!.narration.key).toBe('lfs.full');
  });
  it('liveness bookkeeping stays exact under any action sequence', () => {
    const junk: Action[] = Array.from({ length: 200 }, (_, i) =>
      i % 5 === 4 ? { kind: 'clean' } : w(FILE_BLOCKS[(i * 3) % 8]!),
    );
    const t = simulate(junk, 'lfs');
    expect(t).toHaveLength(LIMITS.maxActions + 1);
    for (const step of t) {
      const s = step.state as LfsState;
      const live = s.segments.reduce((n, _, i) => n + liveCount(s, i), 0);
      expect(live).toBe(8); // every file block has exactly one live copy
    }
  });
});

describe('both modes', () => {
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.actions, p.mode)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    expect(LEAVES).toHaveLength(4);
  });

  it('the lfs-clean preset shows write amplification: the cleaner copies live blocks', () => {
    const p = PRESETS.find((x) => x.id === 'lfs-clean')!;
    const s = simulate(p.actions, 'lfs').at(-1)!.state as LfsState;
    expect(s.totalWrites).toBeGreaterThan(s.userWrites);
  });
  it('counts that can be 1 are not followed by a plural verb', () => {
    for (const v of Object.values(strings.en))
      expect(v).not.toMatch(/\{(freed|dead|moved)\} [a-z ]*block\(s\)/);
  });
});

describe('Fix4 cow-log-structured-fs findings', () => {
  const line = (m: string) => code.code.split('\n')[code.marks[m]![0]! - 1]!;

  it('COW: nothing is lit before a write; a write lights the copy and the root switch (M-fs-implementation-23)', () => {
    const t = simulate([{ kind: 'write', target: 'a1' }], 'cow');
    expect(t[0]!.marks).toEqual([]);
    expect(t[1]!.marks).toContain('copy');
    expect(t[1]!.marks).toContain('commit');
    expect(line('commit')).toContain('live_root = new_root');
    expect(code.marks.copy!.length).toBeGreaterThan(1);
    expect(code.marks.init).toBeUndefined();
  });

  it('LFS: the cleaner narration does not claim a log-head append into a clean segment (L-fs-implementation-33)', () => {
    expect(strings.en['lfs.clean']).toContain('first free slots');
    expect(convEn).toContain('A real LFS writes whole clean segments');
  });
});
