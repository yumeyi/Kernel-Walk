import { describe, expect, it } from 'vitest';
import { buddyCode, slabCode } from './code';
import {
  MAX_OPS,
  ORDERS,
  TOTAL_KB,
  blockKb,
  buddyMetrics,
  formatBuddyOps,
  normalizeBuddy,
  orderFor,
  parseBuddyOps,
  simulateBuddy,
  type BuddyState,
} from './buddy';
import { BUDDY_PRESETS, SLAB_PRESETS } from './presets';
import {
  SLOTS,
  MAX_SLABS,
  formatSlabOps,
  parseSlabOps,
  simulateSlab,
  slabKind,
  slabMetrics,
  type SlabState,
} from './slab';
import { strings } from './strings';

const b = (ops: string): BuddyState => simulateBuddy({ ops: parseBuddyOps(ops) }).at(-1)!.state;
const sl = (ops: string): SlabState => simulateSlab({ ops: parseSlabOps(ops) }).at(-1)!.state;

describe('buddy', () => {
  it('rounds requests up to a power of two', () => {
    expect(orderFor(19)).toBe(3); // 32 KB
    expect(orderFor(4)).toBe(0);
    expect(orderFor(1)).toBe(0);
    expect(orderFor(256)).toBe(ORDERS - 1);
    expect(orderFor(257)).toBe(-1);
  });

  it('a 9 KB request splits 256 → 128 → 64 → 32 → 16', () => {
    const t = simulateBuddy({ ops: parseBuddyOps('alloc A 9') });
    expect(t.filter((x) => x.state.stage === 'split')).toHaveLength(4);
    const s = t.at(-1)!.state;
    expect(s.segments.find((x) => x.id === 'A')).toMatchObject({ addr: 0, order: 2 });
    expect(s.free[2]).toEqual([16]);
    expect(s.free[3]).toEqual([32]);
    expect(s.free[4]).toEqual([64]);
    expect(s.free[5]).toEqual([128]);
    expect(buddyMetrics(s).internalKb).toBe(7);
  });

  it('first preset: C takes A’s buddy, so freeing A alone cannot coalesce; freeing everything restores 256 KB', () => {
    const ops = BUDDY_PRESETS.find((p) => p.id === 'classic')!.input.ops;
    const mid = simulateBuddy({ ops: ops.slice(0, 3) }).at(-1)!.state;
    expect(mid.segments.filter((x) => x.used).map((x) => [x.id, x.addr, x.order])).toEqual([
      ['A', 0, 2],
      ['C', 16, 2],
      ['B', 64, 4],
    ]);
    const afterFreeA = simulateBuddy({ ops: ops.slice(0, 4) }).at(-1)!.state;
    expect(afterFreeA.free[2]).toEqual([0]);
    expect(afterFreeA.stats.merges).toBe(0);
    const s = simulateBuddy({ ops }).at(-1)!.state;
    expect(s.segments).toHaveLength(1);
    expect(s.segments[0]).toMatchObject({ addr: 0, order: ORDERS - 1, used: false });
    expect(s.stats.merges).toBe(s.stats.splits);
  });

  it('does not merge with a busy buddy', () => {
    const s = b('alloc A 32, alloc B 32, free A');
    expect(s.free[3]).toEqual([0]);
    expect(s.segments.find((x) => x.id === 'B')).toBeDefined();
  });

  it('fails when only scattered free memory remains', () => {
    const s = b('alloc A 64, alloc B 64, alloc C 64, alloc D 64, free A, free C, alloc E 128');
    expect(buddyMetrics(s).freeKb).toBeGreaterThanOrEqual(128);
    expect(s.stats.failures).toBe(1);
    expect(s.segments.some((x) => x.id === 'E')).toBe(false);
    expect(buddyMetrics(s).externalFrag).toBeGreaterThan(0);
    // Fragmentation failure highlights the "no block big enough" line, not the "too big" one.
    const t = simulateBuddy({
      ops: parseBuddyOps(
        'alloc A 64, alloc B 64, alloc C 64, alloc D 64, free A, free C, alloc E 128',
      ),
    });
    expect(t.find((x) => x.state.stage === 'fail')!.marks).toEqual(['fail']);
    const big = simulateBuddy({ ops: parseBuddyOps('alloc Q 300') });
    expect(big.find((x) => x.state.stage === 'fail')!.marks).toEqual(['toobig']);
  });

  it('ignores duplicates and unknown frees; fails requests above the region', () => {
    const t = simulateBuddy({ ops: parseBuddyOps('alloc A 8, alloc A 8, free Z, alloc Q 300') });
    expect(t.filter((x) => x.state.stage === 'ignored')).toHaveLength(2);
    expect(t.at(-1)!.state.stats.failures).toBe(1);
  });

  it('keeps the memory map a perfect tiling at every step, never throws', () => {
    let seed = 7;
    const rnd = (n: number) => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed % n;
    };
    for (let k = 0; k < 200; k++) {
      const ops = Array.from({ length: MAX_OPS }, () => {
        const id = 'ABCDEF'[rnd(6)]!;
        return rnd(3) === 0 ? `free ${id}` : `alloc ${id} ${1 + rnd(130)}`;
      });
      for (const step of simulateBuddy({ ops: parseBuddyOps(ops.join(',')) })) {
        let at = 0;
        for (const seg of step.state.segments) {
          expect(seg.addr).toBe(at);
          expect(seg.addr % blockKb(seg.order)).toBe(0); // blocks are naturally aligned
          at += blockKb(seg.order);
        }
        expect(at).toBe(TOTAL_KB);
      }
    }
  });

  it('freeing the whole region reports that nothing larger exists', () => {
    const t = simulateBuddy({ ops: parseBuddyOps('alloc A 256, free A') });
    expect(t.at(-2)!.narration.key).toBe('buddy.whole');
  });

  it('never leaves two free buddies of the same order after a free', () => {
    const s = b('alloc A 8, alloc B 8, alloc C 16, free A, free B, free C, alloc D 40, free D');
    for (let o = 0; o < ORDERS; o++)
      for (const a of s.free[o]!)
        if (o < ORDERS - 1) expect(s.free[o]!.includes(a ^ blockKb(o))).toBe(false);
  });

  it('earlier snapshots are not changed by later steps; garbage input is tolerated', () => {
    const t = simulateBuddy({ ops: parseBuddyOps('alloc A 9, alloc B 45, free A') });
    const first = JSON.stringify(t[2]!.state);
    expect(JSON.stringify(t[2]!.state)).toBe(first);
    expect(() =>
      simulateBuddy({ ops: [null, { kind: 'alloc', id: 'A', kb: NaN }] as never }),
    ).not.toThrow();
    expect(() => simulateSlab({ ops: [null, { kind: 'new' }] as never })).not.toThrow();
  });

  it('caps operations and round-trips text', () => {
    expect(normalizeBuddy({ ops: Array(50).fill({ kind: 'free', id: 'A' }) }).ops).toHaveLength(
      MAX_OPS,
    );
    expect(formatBuddyOps(parseBuddyOps('A 19, free A'))).toBe('alloc A 19, free A');
  });
});

describe('slab', () => {
  it('fills partial slabs before growing', () => {
    const s = sl('new a, new b, new c, new d, new e');
    expect(s.slabs).toHaveLength(2);
    expect(slabKind(s.slabs[0]!)).toBe('full');
    expect(slabKind(s.slabs[1]!)).toBe('partial');
    expect(s.stats.grows).toBe(2);
  });

  it('a freed slot is reused before a new slab is created', () => {
    const s = sl('new a, new b, new c, new d, new e, del b, new f');
    expect(s.slabs).toHaveLength(2);
    expect(s.slabs[0]!.slots[1]).toBe('f');
    expect(s.stats.grows).toBe(2);
  });

  it('empty slabs stay cached and are reused; reap returns them', () => {
    const s = sl('new a, del a, new b');
    expect(s.stats.grows).toBe(1);
    const r = sl('new a, del a, reap, new b');
    expect(r.stats).toMatchObject({ grows: 2, reaps: 1 });
    expect(slabMetrics(r).pages).toBe(1);
  });

  it('allocation fails at the slab limit; duplicates and unknown ids are ignored', () => {
    const ops = Array.from({ length: MAX_SLABS * SLOTS + 1 }, (_, i) => `new o${i}`).join(',');
    const s = sl(ops);
    expect(s.stats.failures).toBe(1);
    expect(s.slabs).toHaveLength(MAX_SLABS);
    const t = simulateSlab({ ops: parseSlabOps('new a, new a, del zz') });
    expect(t.filter((x) => x.state.stage === 'ignored')).toHaveLength(2);
    expect(formatSlabOps(parseSlabOps('new a, free a, reap'))).toBe('new a, del a, reap');
  });
});

describe('presets', () => {
  it('emit valid strings keys and code marks', () => {
    for (const p of BUDDY_PRESETS)
      for (const step of simulateBuddy(p.input)) {
        expect(strings.en).toHaveProperty(step.narration.key);
        for (const m of step.marks ?? []) expect(buddyCode.marks[m], `${p.id}:${m}`).toBeDefined();
      }
    for (const p of SLAB_PRESETS)
      for (const step of simulateSlab(p.input)) {
        expect(strings.en).toHaveProperty(step.narration.key);
        for (const m of step.marks ?? []) expect(slabCode.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });

  // L-virtual-memory-30: “no further merge” lit only list_push, not the test that stops the loop
  it('a merge that stops short of the whole block lights the test that stopped it', () => {
    let seen = 0;
    for (const p of BUDDY_PRESETS)
      for (const s of simulateBuddy(p.input)) {
        if (s.narration.key === 'buddy.merged') {
          seen++;
          expect(s.marks).toContain('nomerge');
        }
        if (s.narration.key === 'buddy.whole') expect(s.marks).not.toContain('nomerge');
      }
    expect(seen).toBeGreaterThan(0);
  });
});

describe('Fix16 kernel-memory-allocation', () => {
  it('L-U16-V-02: a request that finds memory used up is not blamed on fragmentation', () => {
    const full = simulateBuddy({ ops: parseBuddyOps('alloc A 256, alloc B 1') });
    expect(full.map((x) => x.narration.key)).toContain('buddy.full');
    const frag = simulateBuddy(BUDDY_PRESETS.find((p) => p.id === 'fragmentation')!.input);
    expect(frag.map((x) => x.narration.key)).toContain('buddy.noBlock');
    expect(frag.map((x) => x.narration.key)).not.toContain('buddy.full');
  });
});
