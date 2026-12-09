import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Buddy system over a 256 KB region, smallest block 4 KB (one page). A request is rounded up to a
 * power of two; a free block of that size is found by splitting a larger one in halves; a freed block
 * merges with its buddy (the other half it was split from, address XOR size) while that is free.
 * Ties: the lowest-address free block is used.
 */

export const TOTAL_KB = 256;
export const MIN_KB = 4;
export const ORDERS = 7; // 4, 8, 16, 32, 64, 128, 256
export const MAX_OPS = 20;
export const blockKb = (order: number) => MIN_KB << order;

export type BuddyOp = { kind: 'alloc'; id: string; kb: number } | { kind: 'free'; id: string };
export interface BuddyInput {
  ops: BuddyOp[];
}

export interface Segment {
  addr: number;
  order: number;
  used: boolean;
  id: string | null;
  /** Requested size for used blocks. */
  req: number;
}

export type BuddyStage =
  'idle' | 'request' | 'split' | 'allocated' | 'fail' | 'release' | 'merge' | 'freed' | 'ignored';

export interface BuddyStats {
  splits: number;
  merges: number;
  failures: number;
}

export interface BuddyState {
  index: number;
  stage: BuddyStage;
  op: BuddyOp | null;
  segments: Segment[];
  /** Free block addresses (KB offsets) per order, ascending. */
  free: number[][];
  focus: { addr: number; order: number } | null;
  stats: BuddyStats;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));
const cleanId = (s: unknown) =>
  String(s ?? 'A')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 6) || 'A';

export function normalizeBuddy(input: BuddyInput): BuddyInput {
  return {
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): BuddyOp =>
      o?.kind === 'free'
        ? { kind: 'free', id: cleanId(o.id) }
        : {
            kind: 'alloc',
            id: cleanId((o as { id?: string })?.id),
            kb: clampInt((o as { kb?: number })?.kb ?? 1, 1, 1024),
          },
    ),
  };
}

/** "alloc A 9, alloc B 45, free A" (the word alloc is optional when a size follows the name). */
export function parseBuddyOps(text: string): BuddyOp[] {
  const out: BuddyOp[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const s = g.trim();
    let m: RegExpExecArray | null;
    if ((m = /^free\s+(\w+)$/i.exec(s))) out.push({ kind: 'free', id: m[1]! });
    else if ((m = /^(?:alloc\s+)?(\w+)\s+(\d+)$/i.exec(s)))
      out.push({ kind: 'alloc', id: m[1]!, kb: Number(m[2]) });
  }
  return out;
}

export function formatBuddyOps(ops: BuddyOp[]): string {
  return ops.map((o) => (o.kind === 'free' ? `free ${o.id}` : `alloc ${o.id} ${o.kb}`)).join(', ');
}

/** Smallest order whose block fits `kb`, or -1 if it exceeds the whole region. */
export function orderFor(kb: number): number {
  for (let o = 0; o < ORDERS; o++) if (blockKb(o) >= kb) return o;
  return -1;
}

interface Alloc {
  id: string;
  addr: number;
  order: number;
  req: number;
}

export function buddyMetrics(s: BuddyState) {
  const used = s.segments.filter((x) => x.used);
  const usedKb = used.reduce((t, x) => t + blockKb(x.order), 0);
  const reqKb = used.reduce((t, x) => t + x.req, 0);
  const freeSegs = s.segments.filter((x) => !x.used);
  const freeKb = freeSegs.reduce((t, x) => t + blockKb(x.order), 0);
  const largest = freeSegs.reduce((m, x) => Math.max(m, blockKb(x.order)), 0);
  return {
    usedKb,
    reqKb,
    internalKb: usedKb - reqKb,
    freeKb,
    largestFreeKb: largest,
    /** 1 − largest/free: how scattered the free memory is (0 when it is one block). */
    externalFrag: freeKb === 0 ? 0 : 1 - largest / freeKb,
  };
}

export function simulateBuddy(raw: BuddyInput): Trace<BuddyState, StringKey> {
  const input = normalizeBuddy(raw);
  const free: number[][] = Array.from({ length: ORDERS }, () => []);
  free[ORDERS - 1] = [0];
  let allocs: Alloc[] = [];
  let s: BuddyState = {
    index: -1,
    stage: 'idle',
    op: null,
    segments: [],
    free: [],
    focus: null,
    stats: { splits: 0, merges: 0, failures: 0 },
  };
  const steps: Step<BuddyState, StringKey>[] = [];

  const segs = (): Segment[] => {
    const out: Segment[] = [];
    free.forEach((list, order) =>
      list.forEach((addr) => out.push({ addr, order, used: false, id: null, req: 0 })),
    );
    for (const a of allocs)
      out.push({ addr: a.addr, order: a.order, used: true, id: a.id, req: a.req });
    return out.sort((x, y) => x.addr - y.addr);
  };
  const push = (
    patch: Partial<BuddyState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = {
      ...s,
      ...patch,
      segments: segs(),
      free: free.map((l) => Object.freeze(l.slice()) as number[]),
    };
    Object.freeze(s.segments);
    Object.freeze(s.free);
    Object.freeze(s.stats);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const insert = (order: number, addr: number) => {
    free[order]!.push(addr);
    free[order]!.sort((a, b) => a - b);
  };
  const remove = (order: number, addr: number) => {
    free[order] = free[order]!.filter((a) => a !== addr);
  };

  push({}, 'buddy.start', { total: TOTAL_KB, min: MIN_KB }, []);

  input.ops.forEach((op, index) => {
    const common = { index, op, focus: null };
    if (op.kind === 'alloc') {
      if (allocs.some((a) => a.id === op.id)) {
        push({ ...common, stage: 'ignored' }, 'buddy.ignoreAlloc', { id: op.id }, []);
        return;
      }
      const need = orderFor(op.kb);
      if (need < 0) {
        push(
          { ...common, stage: 'fail', stats: { ...s.stats, failures: s.stats.failures + 1 } },
          'buddy.tooBig',
          { id: op.id, kb: op.kb, max: TOTAL_KB },
          ['toobig'],
        );
        return;
      }
      push(
        { ...common, stage: 'request' },
        'buddy.request',
        { id: op.id, kb: op.kb, size: blockKb(need) },
        ['request'],
      );
      let k = need;
      while (k < ORDERS && free[k]!.length === 0) k++;
      if (k === ORDERS) {
        // too little free memory in total is not fragmentation (Fix16 L-U16-V-02)
        const freeKb = buddyMetrics(s).freeKb;
        push(
          { stage: 'fail', stats: { ...s.stats, failures: s.stats.failures + 1 } },
          freeKb >= blockKb(need) ? 'buddy.noBlock' : 'buddy.full',
          { id: op.id, size: blockKb(need), free: freeKb },
          ['fail'],
        );
        return;
      }
      while (k > need) {
        const addr = free[k]!.shift()!;
        const half = blockKb(k - 1);
        insert(k - 1, addr);
        insert(k - 1, addr + half);
        k--;
        push(
          {
            stage: 'split',
            focus: { addr, order: k },
            stats: { ...s.stats, splits: s.stats.splits + 1 },
          },
          'buddy.split',
          { size: half * 2, half, a: addr, b: addr + half },
          ['split'],
        );
      }
      const addr = free[need]!.shift()!;
      allocs = [...allocs, { id: op.id, addr, order: need, req: op.kb }];
      push(
        { stage: 'allocated', focus: { addr, order: need } },
        'buddy.allocated',
        { id: op.id, addr, size: blockKb(need), waste: blockKb(need) - op.kb },
        ['take'],
      );
      return;
    }
    // free
    const a = allocs.find((x) => x.id === op.id);
    if (!a) {
      push({ ...common, stage: 'ignored' }, 'buddy.ignoreFree', { id: op.id }, []);
      return;
    }
    push(
      { ...common, stage: 'release', focus: { addr: a.addr, order: a.order } },
      'buddy.release',
      { id: op.id, addr: a.addr, size: blockKb(a.order) },
      ['free'],
    );
    allocs = allocs.filter((x) => x !== a);
    let addr = a.addr;
    let order = a.order;
    insert(order, addr);
    let merged = false;
    while (order < ORDERS - 1) {
      const size = blockKb(order);
      const buddy = addr ^ size;
      if (!free[order]!.includes(buddy)) break;
      remove(order, addr);
      remove(order, buddy);
      const lo = Math.min(addr, buddy);
      insert(order + 1, lo);
      merged = true;
      push(
        {
          stage: 'merge',
          focus: { addr: lo, order: order + 1 },
          stats: { ...s.stats, merges: s.stats.merges + 1 },
        },
        'buddy.merge',
        { size, a: addr, b: buddy, big: size * 2 },
        ['merge'],
      );
      addr = lo;
      order++;
    }
    if (order === ORDERS - 1) {
      push({ stage: 'freed', focus: { addr, order } }, 'buddy.whole', { size: blockKb(order) }, [
        'insert',
      ]);
    } else if (!merged) {
      const size = blockKb(order);
      push(
        { stage: 'freed', focus: { addr, order } },
        'buddy.noMerge',
        { size, buddy: addr ^ size },
        ['nomerge', 'insert'],
      );
    } else {
      // the merging loop stopped because this block's buddy is not free
      push({ stage: 'freed', focus: { addr, order } }, 'buddy.merged', { size: blockKb(order) }, [
        'nomerge',
        'insert',
      ]);
    }
  });
  push({ stage: 'idle', op: null, focus: null }, 'buddy.done', {}, []);
  return steps;
}
