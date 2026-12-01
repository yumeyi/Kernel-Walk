import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * One slab cache for objects of a single type. A slab is one page holding SLOTS objects. Policy:
 * allocate from a partial slab (lowest index) first, then reuse an empty slab, and only then grow the
 * cache by taking a new page from the page allocator. Freed objects go back to their slab; empty slabs
 * stay cached until `reap` hands them back (the kernel does this under memory pressure).
 */

export const SLOTS = 4;
export const MAX_SLABS = 6;
export const MAX_OPS = 32;

export type SlabOp = { kind: 'new'; id: string } | { kind: 'del'; id: string } | { kind: 'reap' };
export interface SlabInput {
  ops: SlabOp[];
}

export type SlabStage = 'idle' | 'alloc' | 'grow' | 'free' | 'reap' | 'full' | 'ignored';
export type SlabKind = 'full' | 'partial' | 'empty';

export interface Slab {
  /** Stable number, so a slab keeps its name while others are reaped. */
  no: number;
  slots: (string | null)[];
}

export interface SlabStats {
  grows: number;
  reaps: number;
  allocs: number;
  frees: number;
  failures: number;
}

export interface SlabState {
  index: number;
  stage: SlabStage;
  op: SlabOp | null;
  slabs: Slab[];
  focus: { slab: number; slot: number } | null;
  stats: SlabStats;
}

export const slabKind = (s: Slab): SlabKind => {
  const n = s.slots.filter((x) => x !== null).length;
  return n === 0 ? 'empty' : n === SLOTS ? 'full' : 'partial';
};

export function slabMetrics(s: SlabState) {
  const objects = s.slabs.reduce((t, x) => t + x.slots.filter((o) => o !== null).length, 0);
  const capacity = s.slabs.length * SLOTS;
  return {
    objects,
    capacity,
    pages: s.slabs.length,
    full: s.slabs.filter((x) => slabKind(x) === 'full').length,
    partial: s.slabs.filter((x) => slabKind(x) === 'partial').length,
    empty: s.slabs.filter((x) => slabKind(x) === 'empty').length,
    utilization: capacity === 0 ? 0 : objects / capacity,
  };
}

const cleanId = (s: unknown) =>
  String(s ?? 'a')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 6) || 'a';

export function normalizeSlab(input: SlabInput): SlabInput {
  return {
    ops: (input?.ops ?? [])
      .slice(0, MAX_OPS)
      .map((o): SlabOp =>
        o?.kind === 'reap'
          ? { kind: 'reap' }
          : o?.kind === 'del'
            ? { kind: 'del', id: cleanId(o.id) }
            : { kind: 'new', id: cleanId((o as { id?: string })?.id) },
      ),
  };
}

/** "new a, new b, del a, reap" */
export function parseSlabOps(text: string): SlabOp[] {
  const out: SlabOp[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const s = g.trim();
    let m: RegExpExecArray | null;
    if (/^reap$/i.test(s)) out.push({ kind: 'reap' });
    else if ((m = /^new\s+(\w+)$/i.exec(s))) out.push({ kind: 'new', id: m[1]! });
    else if ((m = /^(?:del|free)\s+(\w+)$/i.exec(s))) out.push({ kind: 'del', id: m[1]! });
  }
  return out;
}

export function formatSlabOps(ops: SlabOp[]): string {
  return ops.map((o) => (o.kind === 'reap' ? 'reap' : `${o.kind} ${o.id}`)).join(', ');
}

export function simulateSlab(raw: SlabInput): Trace<SlabState, StringKey> {
  const input = normalizeSlab(raw);
  let nextNo = 1;
  let s: SlabState = {
    index: -1,
    stage: 'idle',
    op: null,
    slabs: [],
    focus: null,
    stats: { grows: 0, reaps: 0, allocs: 0, frees: 0, failures: 0 },
  };
  const steps: Step<SlabState, StringKey>[] = [];
  const push = (
    patch: Partial<SlabState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    for (const sl of s.slabs) Object.freeze(sl.slots);
    Object.freeze(s.slabs);
    Object.freeze(s.stats);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const place = (slabs: Slab[], i: number, slot: number, v: string | null): Slab[] =>
    slabs.map((x, j) =>
      j === i ? { ...x, slots: x.slots.map((o, k) => (k === slot ? v : o)) } : x,
    );
  const where = (id: string) => {
    for (let i = 0; i < s.slabs.length; i++) {
      const k = s.slabs[i]!.slots.indexOf(id);
      if (k >= 0) return { i, k };
    }
    return null;
  };

  push({}, 'slab.start', { slots: SLOTS }, []);

  input.ops.forEach((op, index) => {
    const common = { index, op, focus: null };
    if (op.kind === 'new') {
      if (where(op.id)) {
        push({ ...common, stage: 'ignored' }, 'slab.ignoreNew', { id: op.id }, []);
        return;
      }
      push({ ...common, stage: 'alloc' }, 'slab.request', { id: op.id }, ['alloc']);
      let i = s.slabs.findIndex((x) => slabKind(x) === 'partial');
      let key: StringKey = 'slab.fromPartial';
      let marks = ['partial'];
      if (i < 0) {
        i = s.slabs.findIndex((x) => slabKind(x) === 'empty');
        key = 'slab.fromEmpty';
        marks = ['empty'];
      }
      if (i < 0) {
        if (s.slabs.length >= MAX_SLABS) {
          push(
            { stage: 'full', stats: { ...s.stats, failures: s.stats.failures + 1 } },
            'slab.noMemory',
            { max: MAX_SLABS },
            ['limit'],
          );
          return;
        }
        const slab: Slab = { no: nextNo++, slots: Array.from({ length: SLOTS }, () => null) };
        push(
          {
            stage: 'grow',
            slabs: [...s.slabs, slab],
            stats: { ...s.stats, grows: s.stats.grows + 1 },
          },
          'slab.grow',
          { n: slab.no, slots: SLOTS },
          ['grow'],
        );
        i = s.slabs.length - 1;
        key = 'slab.fromNew';
        marks = ['take'];
      }
      const k = s.slabs[i]!.slots.indexOf(null);
      push(
        {
          stage: 'alloc',
          slabs: place(s.slabs, i, k, op.id),
          focus: { slab: i, slot: k },
          stats: { ...s.stats, allocs: s.stats.allocs + 1 },
        },
        key,
        { id: op.id, n: s.slabs[i]!.no, slot: k },
        marks,
      );
      return;
    }
    if (op.kind === 'del') {
      const w = where(op.id);
      if (!w) {
        push({ ...common, stage: 'ignored' }, 'slab.ignoreDel', { id: op.id }, []);
        return;
      }
      const slabs = place(s.slabs, w.i, w.k, null);
      const kind = slabKind(slabs[w.i]!);
      push(
        {
          ...common,
          stage: 'free',
          slabs,
          focus: { slab: w.i, slot: w.k },
          stats: { ...s.stats, frees: s.stats.frees + 1 },
        },
        kind === 'empty' ? 'slab.freeEmpty' : 'slab.free',
        { id: op.id, n: slabs[w.i]!.no },
        kind === 'empty' ? ['free', 'became-empty'] : ['free'],
      );
      return;
    }
    const keep = s.slabs.filter((x) => slabKind(x) !== 'empty');
    const n = s.slabs.length - keep.length;
    push(
      { ...common, stage: 'reap', slabs: keep, stats: { ...s.stats, reaps: s.stats.reaps + n } },
      n ? 'slab.reap' : 'slab.reapNone',
      { n },
      ['reap'],
    );
  });
  push({ stage: 'idle', op: null, focus: null }, 'slab.done', {}, []);
  return steps;
}
