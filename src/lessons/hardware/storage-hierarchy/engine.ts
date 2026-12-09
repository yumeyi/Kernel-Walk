import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

// ------------------------------------------------------------------ latency ladder
/** Typical access times in nanoseconds (order of magnitude for current hardware, not a specific product). */
export const LEVELS = [
  { id: 'reg', ns: 0.3 },
  { id: 'l1', ns: 1 },
  { id: 'l2', ns: 4 },
  { id: 'l3', ns: 15 },
  { id: 'dram', ns: 80 },
  { id: 'nvme', ns: 80_000 },
  { id: 'hdd', ns: 8_000_000 },
  // Network round trips are not a storage level: they follow the storage levels as their own
  // group (a data-center round trip is faster than a hard disk), so the ladder is ordered per group.
  { id: 'lan', ns: 100_000, group: 'network' },
  { id: 'wan', ns: 150_000_000, group: 'network' },
] as const;
export type LevelId = (typeof LEVELS)[number]['id'];

/** Format a duration in seconds with the largest sensible unit. Returns [value, unit key]. */
export function humanTime(seconds: number): {
  value: number;
  unit: 'sec' | 'min' | 'hour' | 'day' | 'month' | 'year';
} {
  const units = [
    ['sec', 1],
    ['min', 60],
    ['hour', 3600],
    ['day', 86400],
    ['month', 86400 * 30],
    ['year', 86400 * 365],
  ] as const;
  let best: (typeof units)[number] = units[0];
  for (const u of units) if (seconds >= u[1]) best = u;
  const value = seconds / best[1];
  return { value: Math.round(value * 10) / 10, unit: best[0] };
}

/** Formats nanoseconds for the “real” column. */
export function realTime(ns: number): { value: number; unit: 'ns' | 'µs' | 'ms' } {
  if (ns >= 1e6) return { value: ns / 1e6, unit: 'ms' };
  if (ns >= 1e3) return { value: ns / 1e3, unit: 'µs' };
  return { value: ns, unit: 'ns' };
}

// ------------------------------------------------------------------ two-level cache
export type WorkloadId = 'locality' | 'scan' | 'writes';
export const WORKLOADS: WorkloadId[] = ['locality', 'scan', 'writes'];
export interface Access {
  op: 'r' | 'w';
  block: string;
}
export const COST = { l1: 1, l2: 4, mem: 100 } as const;
export const CAP = { l1: 2, l2: 4 } as const;

export function workload(id: WorkloadId): Access[] {
  const r = (b: string): Access => ({ op: 'r', block: b });
  const w = (b: string): Access => ({ op: 'w', block: b });
  if (id === 'locality') return ['A', 'B', 'A', 'B', 'A', 'C', 'A', 'B', 'A', 'C'].map(r);
  if (id === 'scan') return 'ABCDEFGHIJ'.split('').map(r);
  // Reading A again keeps its dirty L2 copy in use, so the read of F pushes the dirty B out of L2
  // instead: memory finally gets B's new version, while A's copy in memory stays stale.
  return [r('A'), w('A'), r('A'), w('B'), r('C'), r('D'), r('A'), r('E'), r('F'), r('G')];
}

export interface Slot {
  block: string;
  ver: number;
  dirty: boolean;
}
export interface State {
  l1: Slot[];
  l2: Slot[];
  mem: Record<string, number>;
  hits: { l1: number; l2: number; mem: number };
  time: number;
  accesses: number;
  at: number;
  current: string | null;
}

export const memVer = (s: State, b: string) => s.mem[b] ?? 0;
export const amat = (s: State) => (s.accesses === 0 ? 0 : s.time / s.accesses);

/** Blocks whose copies disagree between levels (the consistency problem). */
export function staleBlocks(s: State): string[] {
  const latest = new Map<string, number>();
  for (const sl of [...s.l1, ...s.l2])
    latest.set(sl.block, Math.max(latest.get(sl.block) ?? 0, sl.ver));
  const out: string[] = [];
  for (const [b, v] of latest) {
    const copies = [
      s.l1.find((x) => x.block === b)?.ver,
      s.l2.find((x) => x.block === b)?.ver,
      memVer(s, b),
    ].filter((x): x is number => x !== undefined);
    if (copies.some((c) => c !== v)) out.push(b);
  }
  return out.sort();
}

export function simulate(id: WorkloadId): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    l1: [],
    l2: [],
    mem: {},
    hits: { l1: 0, l2: 0, mem: 0 },
    time: 0,
    accesses: 0,
    at: -1,
    current: null,
  };
  const push = (key: StringKey, marks: string[], patch: Partial<State>, params: Params = {}) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };

  /** Insert at MRU of a level; returns the evicted slot (if any). */
  const insert = (list: Slot[], slot: Slot, cap: number): { list: Slot[]; victim: Slot | null } => {
    const rest = list.filter((x) => x.block !== slot.block);
    const victim = rest.length >= cap ? rest[0]! : null;
    return { list: [...(victim ? rest.slice(1) : rest), slot], victim };
  };

  push('step.init', ['init'], {}, { c1: CAP.l1, c2: CAP.l2 });
  let lastStale = '';
  workload(id).forEach((a, idx) => {
    const base = { at: idx, current: a.block, accesses: s.accesses + 1 };
    const in1 = s.l1.find((x) => x.block === a.block);
    const in2 = s.l2.find((x) => x.block === a.block);
    let l1 = s.l1;
    let l2 = s.l2;
    let mem = s.mem;
    let cost: number;
    let level: 'l1' | 'l2' | 'mem';
    let slot: Slot;
    // dirty lines pushed down a level by this access (write-back happens on eviction)
    const written: { block: string; ver: number; from: 'L1' | 'L2'; to: 'L2' | 'mem' }[] = [];
    if (in1) {
      level = 'l1';
      cost = COST.l1;
      slot = in1;
    } else if (in2) {
      level = 'l2';
      cost = COST.l2;
      slot = { ...in2, dirty: false };
    } else {
      level = 'mem';
      cost = COST.mem;
      slot = { block: a.block, ver: memVer(s, a.block), dirty: false };
    }
    // Making room comes first, in the order the steps show it: L1 evicts its LRU line and writes it
    // back (if dirty); only then does the accessed block take its place in L2.
    let victim1: Slot | null = null;
    if (!in1) {
      // bring into L1 (the L2 copy stays; L2 evictions do not invalidate L1, so the levels are not strictly inclusive)
      const r1 = insert(l1, slot, CAP.l1);
      l1 = r1.list;
      victim1 = r1.victim;
      if (r1.victim?.dirty) {
        const v = r1.victim;
        if (l2.some((x) => x.block === v.block)) {
          // The write-back touches the L2 line, so it becomes L2's most recently used.
          l2 = [
            ...l2.filter((x) => x.block !== v.block),
            { block: v.block, ver: v.ver, dirty: true },
          ];
          written.push({ block: v.block, ver: v.ver, from: 'L1', to: 'L2' });
        } else {
          // Not strictly inclusive: L2 may have evicted its copy earlier, so write straight to memory.
          mem = { ...mem, [v.block]: v.ver };
          written.push({ block: v.block, ver: v.ver, from: 'L1', to: 'mem' });
        }
      }
    } else {
      l1 = [...l1.filter((x) => x.block !== a.block), in1];
    }
    // L2 once room has been made, before the accessed block is placed (what the write-backs show)
    let l2Room = l2;
    if (in1) {
      // an L1 hit leaves L2 alone
    } else if (in2) {
      // An L2 hit is a use of that L2 line too: move it to L2's MRU end.
      l2 = [...l2.filter((x) => x.block !== a.block), in2];
    } else {
      const r2 = insert(l2, { ...slot }, CAP.l2);
      l2 = r2.list;
      const v2 = r2.victim;
      if (v2) l2Room = l2Room.filter((x) => x !== v2);
      if (v2?.dirty) {
        mem = { ...mem, [v2.block]: v2.ver };
        written.push({ block: v2.block, ver: v2.ver, from: 'L2', to: 'mem' });
      }
    }
    // Show each write-back with the victim gone and the accessed block not yet in place, so the
    // access step that follows only adds the block (or, for an L2 hit, moves it to L2's MRU end).
    if (written.length > 0) {
      const mid = {
        at: idx,
        current: a.block,
        l1: s.l1.filter((x) => x !== victim1),
        l2: l2Room,
        mem,
      };
      for (const wb of written) {
        push(wb.to === 'mem' ? 'step.writeBackMem' : 'step.writeBack', ['writeback'], mid, wb);
      }
    }
    const hits = { ...s.hits, [level]: s.hits[level] + 1 };
    if (a.op === 'r') {
      push(
        `read.${level}` as StringKey,
        [`read-${level}`],
        { ...base, l1, l2, mem, hits, time: s.time + cost },
        { block: a.block, cost },
      );
    } else {
      const cur = l1.find((x) => x.block === a.block)!;
      const nv = cur.ver + 1;
      l1 = l1.map((x) => (x.block === a.block ? { ...x, ver: nv, dirty: true } : x));
      push(
        'write.l1',
        level === 'l1' ? ['write'] : [`read-${level}`, 'write'],
        { ...base, l1, l2, mem, hits, time: s.time + cost },
        { block: a.block, cost, ver: nv, level: level === 'l1' ? 1 : level === 'l2' ? 2 : 3 },
      );
    }
    const lost = staleBlocks(s);
    // report stale copies only when the set changes, not after every access
    const key = lost.join(' ');
    // the narration gets the array: `t` joins it with the locale's list separator
    if (lost.length && key !== lastStale) push('step.stale', ['coherence'], {}, { blocks: lost });
    lastStale = key;
  });
  const stale = staleBlocks(s).length;
  // the summary step accesses nothing: no access stays marked as in progress
  push(
    stale === 1 ? 'step.doneOne' : 'step.done',
    ['done'],
    { at: workload(id).length, current: null },
    { amat: amat(s).toFixed(1), stale },
  );
  return steps;
}
