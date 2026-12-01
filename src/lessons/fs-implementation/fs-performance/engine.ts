import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export type WorkloadId = 'scan' | 'hotscan' | 'rewrite';
export const WORKLOADS: WorkloadId[] = ['scan', 'hotscan', 'rewrite'];
export type WriteMode = 'sync' | 'async';

export interface Access {
  op: 'r' | 'w';
  block: number;
}

export interface Input {
  workload: WorkloadId;
  /** Cache capacity in blocks. */
  cache: number;
  /** Blocks prefetched after a sequential read (0 = off). */
  readAhead: number;
  freeBehind: boolean;
  write: WriteMode;
}

export const LIMITS = { minCache: 2, maxCache: 16, maxReadAhead: 8 } as const;
export const COST = { hit: 1, disk: 10 } as const;

export interface Slot {
  block: number;
  dirty: boolean;
  /** Brought in by read-ahead and not yet used. */
  pre: boolean;
}
export interface State {
  /** LRU order: index 0 is the next victim. */
  cache: Slot[];
  hits: number;
  misses: number;
  diskReads: number;
  diskWrites: number;
  /** Time the program waited (disk reads on the critical path, sync writes, hits). */
  time: number;
  /** Position in the workload; the access just executed. */
  at: number;
  access: Access | null;
}

export const HOT_BLOCKS = [100, 200, 300] as const;

export function workload(id: WorkloadId): Access[] {
  if (id === 'scan') return Array.from({ length: 24 }, (_, i) => ({ op: 'r', block: i }));
  if (id === 'hotscan') {
    const out: Access[] = [];
    for (let i = 0; i < 24; i++) {
      // Hot blocks live in three different files (file = block / 100), so touching them never
      // looks sequential and free-behind never drops them; only the scan should be freed behind.
      out.push({ op: 'r', block: HOT_BLOCKS[i % 3]! });
      out.push({ op: 'r', block: i }); // sequential scan
    }
    return out;
  }
  // rewrite: update the same 6 blocks twice, then read one back
  const out: Access[] = [];
  for (let pass = 0; pass < 2; pass++) for (let b = 0; b < 6; b++) out.push({ op: 'w', block: b });
  out.push({ op: 'r', block: 0 });
  return out;
}

export function normalize(i: Input): Input {
  const c = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v) : lo));
  return {
    workload: WORKLOADS.includes(i.workload) ? i.workload : 'scan',
    cache: c(i.cache, LIMITS.minCache, LIMITS.maxCache),
    readAhead: c(i.readAhead, 0, LIMITS.maxReadAhead),
    freeBehind: Boolean(i.freeBehind),
    write: i.write === 'async' ? 'async' : 'sync',
  };
}

export function simulate(raw: Input): Trace<State, StringKey> {
  const o = normalize(raw);
  const w = workload(o.workload);
  let s: State = {
    cache: [],
    hits: 0,
    misses: 0,
    diskReads: 0,
    diskWrites: 0,
    time: 0,
    at: -1,
    access: null,
  };
  const steps: Step<State, StringKey>[] = [];
  /** Sequential detection is per file (blocks 100·f … 100·f+99), like a per-open-file read-ahead state. */
  const lastRead = new Map<number, number>();
  const push = (key: StringKey, marks: string[], patch: Partial<State>, params: Params = {}) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };

  /** Insert at MRU; evict the LRU slot if full. Returns the evicted slot and whether a dirty write-back happened. */
  const insert = (
    cache: Slot[],
    slot: Slot,
  ): { cache: Slot[]; writes: number; victim: number | null } => {
    let next = cache.filter((x) => x.block !== slot.block);
    let writes = 0;
    let victim: number | null = null;
    if (next.length >= o.cache) {
      const v = next[0]!;
      victim = v.block;
      if (v.dirty) writes++;
      next = next.slice(1);
    }
    return { cache: [...next, slot], writes, victim };
  };

  // Last block of each file (file = block / 100): read-ahead never goes past the end of a file.
  const lastBlock = new Map<number, number>();
  for (const a of w) {
    const f = Math.floor(a.block / 100);
    lastBlock.set(f, Math.max(lastBlock.get(f) ?? a.block, a.block));
  }

  push('step.init', ['init'], {}, { cache: o.cache });
  w.forEach((a, idx) => {
    const found = s.cache.find((x) => x.block === a.block);
    const base = { at: idx, access: a };
    if (a.op === 'r') {
      let cache = s.cache;
      let diskWrites = s.diskWrites;
      let diskReads = s.diskReads;
      let time = s.time;
      const file = Math.floor(a.block / 100);
      const sequential = lastRead.get(file) === a.block - 1;
      lastRead.set(file, a.block);
      if (found) {
        cache = [...cache.filter((x) => x.block !== a.block), { ...found, pre: false }];
        time += COST.hit;
        s = { ...s, hits: s.hits + 1 };
        push(
          found.pre ? 'step.hitPrefetched' : 'step.hit',
          ['hit'],
          { ...base, cache, time },
          { block: a.block },
        );
      } else {
        // Free-behind releases the block just passed *before* the new one needs a slot, so a
        // sequential scan recycles its own buffer instead of evicting someone else's hot block.
        const behind = cache.find((x) => x.block === a.block - 1);
        if (o.freeBehind && sequential && behind && !behind.dirty) {
          cache = cache.filter((x) => x !== behind);
          push('step.freebehind', ['freebehind-miss'], { ...base, cache }, { block: behind.block });
        }
        const r = insert(cache, { block: a.block, dirty: false, pre: false });
        cache = r.cache;
        diskWrites += r.writes;
        diskReads += 1;
        // a dirty victim is written back before its slot can take the new block: the reader waits for both
        time += COST.disk + (r.writes > 0 ? COST.disk : 0);
        s = { ...s, misses: s.misses + 1 };
        push(
          r.victim === null ? 'step.miss' : r.writes > 0 ? 'step.missEvictDirty' : 'step.missEvict',
          ['read'],
          { ...base, cache, time, diskReads, diskWrites },
          { block: a.block, victim: r.victim ?? -1 },
        );
      }
      // On a hit, too, the consumed block goes before read-ahead takes slots, so the prefetch does
      // not evict a block the scan has not read yet while the used one stays (same rule as a miss).
      if (o.freeBehind && sequential) {
        const prev = cache.find((x) => x.block === a.block - 1);
        if (prev && !prev.dirty) {
          cache = cache.filter((x) => x !== prev);
          push('step.freebehind', ['freebehind'], { ...base, cache }, { block: prev.block });
        }
      }
      if (o.readAhead > 0 && sequential) {
        const fetched: number[] = [];
        // prefetched blocks share the one LRU list: a window too big for the cache evicts blocks,
        // even earlier prefetched ones not read yet (read-ahead thrashing); name them all
        const evicted: number[] = [];
        const unused: number[] = [];
        for (let k = 1; k <= Math.min(o.readAhead, o.cache - 1); k++) {
          if (a.block + k > lastBlock.get(file)!) break;
          if (cache.some((x) => x.block === a.block + k)) continue;
          const v = cache[0];
          const r = insert(cache, { block: a.block + k, dirty: false, pre: true });
          if (r.victim !== null) {
            evicted.push(r.victim);
            if (v?.pre) unused.push(r.victim);
          }
          cache = r.cache;
          diskWrites += r.writes;
          diskReads += 1;
          fetched.push(a.block + k);
        }
        if (fetched.length) {
          push(
            unused.length
              ? 'step.readaheadThrash'
              : evicted.length
                ? 'step.readaheadEvict'
                : 'step.readahead',
            ['readahead'],
            { ...base, cache, diskReads, diskWrites },
            {
              block: a.block,
              n: fetched.length,
              list: fetched,
              evicted,
              unused,
            },
          );
        }
      }
    } else if (o.write === 'sync') {
      const r = insert(s.cache, { block: a.block, dirty: false, pre: false });
      push(
        'step.writeSync',
        ['writethrough'],
        {
          ...base,
          cache: r.cache,
          diskWrites: s.diskWrites + 1 + r.writes,
          time: s.time + COST.disk,
        },
        { block: a.block },
      );
    } else {
      const was = found?.dirty ?? false;
      const r = insert(s.cache, { block: a.block, dirty: true, pre: false });
      // A full cache of dirty blocks makes the writer wait while the victim is written back.
      const stall = r.writes > 0 ? COST.disk : 0;
      push(
        stall ? 'step.writeEvictDirty' : was ? 'step.writeCoalesced' : 'step.writeAsync',
        ['writeback'],
        {
          ...base,
          cache: r.cache,
          diskWrites: s.diskWrites + r.writes,
          time: s.time + COST.hit + stall,
        },
        { block: a.block, victim: r.victim ?? -1 },
      );
    }
  });
  const dirty = s.cache.filter((x) => x.dirty).length;
  push(
    dirty ? 'step.flush' : 'step.done',
    dirty ? ['flush'] : [], // nothing dirty: flush_dirty() writes nothing
    {
      cache: s.cache.map((x) => ({ ...x, dirty: false })),
      diskWrites: s.diskWrites + dirty,
      // every access is done: none stays highlighted as current
      at: w.length,
      access: null,
    },
    { dirty, time: s.time, reads: s.diskReads, writes: s.diskWrites + dirty },
  );
  return steps;
}

export interface Summary {
  time: number;
  diskReads: number;
  diskWrites: number;
  hits: number;
  misses: number;
}
export function summary(i: Input): Summary {
  const f = simulate(i).at(-1)!.state;
  return {
    time: f.time,
    diskReads: f.diskReads,
    diskWrites: f.diskWrites,
    hits: f.hits,
    misses: f.misses,
  };
}
