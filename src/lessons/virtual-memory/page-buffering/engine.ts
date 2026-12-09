import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Page buffering and prepaging on top of LRU replacement.
 *
 * Frames are empty, resident, or *free with identity*: a frame on the free list that still holds
 * the contents of the page it had. In `pool` mode a background daemon keeps at least `pool` frames
 * free by evicting the least recently used pages (writing dirty ones back without making the
 * process wait). A fault on a page whose frame is still on the free list is a *soft fault*: the
 * frame is taken back, no disk I/O. A hard fault must read the page: that read always stalls the
 * process, and so does a write-back of a dirty victim when no free frame is available.
 *
 * Prepaging reads `prefetch` consecutive pages after the faulting page together with it (one
 * seek, so each extra page costs only the transfer).
 *
 * Time units (arbitrary): read R = 10, synchronous write W = 10, extra prefetched page S = 2.
 */

export const COST = { read: 10, write: 10, extra: 2 } as const;

export const MODES = ['plain', 'pool'] as const;
export type Mode = (typeof MODES)[number];

export const LIMITS = {
  minFrames: 2,
  maxFrames: 8,
  maxPrefetch: 4,
  maxRefs: 50,
  maxPage: 99,
} as const;

export interface Ref {
  page: number;
  write: boolean;
}

export interface BufferInput {
  mode: Mode;
  frames: number;
  /** Target size of the free-frame pool (pool mode). */
  pool: number;
  /** Pages read ahead on every hard fault. */
  prefetch: number;
  refs: Ref[];
}

export type Frame =
  | { state: 'empty' }
  | {
      state: 'resident';
      page: number;
      dirty: boolean;
      last: number;
      /** Brought in by prepaging and not referenced yet. */
      untouchedPrefetch: boolean;
    }
  | { state: 'free'; page: number; freedAt: number; untouchedPrefetch: boolean };

export type Kind =
  | 'idle'
  | 'hit'
  | 'reclaim'
  | 'fault'
  | 'alloc'
  | 'write'
  | 'read'
  | 'prefetch'
  | 'daemon'
  | 'done';

export interface BufferState {
  index: number;
  kind: Kind;
  frames: readonly Frame[];
  /** Frame touched by this step (for highlighting). */
  frame: number | null;
  hardFaults: number;
  softFaults: number;
  /** Disk reads (including prefetched pages). */
  reads: number;
  /** Disk writes, background or synchronous. */
  writes: number;
  /** Writes that made the process wait. */
  syncWrites: number;
  wait: number;
  prefetchUsed: number;
  prefetchWasted: number;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(input: BufferInput): BufferInput {
  const frames = clampInt(input?.frames, LIMITS.minFrames, LIMITS.maxFrames);
  return {
    mode: input?.mode === 'pool' ? 'pool' : 'plain',
    frames,
    pool: clampInt(input?.pool, 0, frames - 1),
    prefetch: clampInt(input?.prefetch, 0, Math.min(LIMITS.maxPrefetch, frames - 1)),
    refs: (input?.refs ?? []).slice(0, LIMITS.maxRefs).map((r) => ({
      page: clampInt(r?.page, 0, LIMITS.maxPage),
      write: !!r?.write,
    })),
  };
}

/**
 * "7 0 1w" → refs plus the tokens that were rejected (not a page number 0–maxPage,
 * optionally followed by w), so the input panel can tell the learner what it ignored.
 */
export function parseRefsDetailed(text: string): { refs: Ref[]; rejected: string[] } {
  const refs: Ref[] = [];
  const rejected: string[] = [];
  for (const tok of text.split(/[\s,;]+/)) {
    if (tok === '') continue;
    const m = /^(\d+)([wW]?)$/.exec(tok);
    const page = m ? Number(m[1]) : NaN;
    if (m && page <= LIMITS.maxPage) refs.push({ page, write: m[2] !== '' });
    else rejected.push(tok);
  }
  return { refs, rejected };
}

/** "7 0 1w" → refs (a trailing w marks a write); invalid tokens are skipped. */
export function parseRefs(text: string): Ref[] {
  return parseRefsDetailed(text).refs;
}

export const formatRefs = (refs: readonly Ref[]) =>
  refs.map((r) => `${r.page}${r.write ? 'w' : ''}`).join(' ');

export function simulate(raw: BufferInput): Trace<BufferState, StringKey> {
  const input = normalize(raw);
  const { mode, refs } = input;
  const P = mode === 'pool' ? input.pool : 0;
  const n = input.prefetch;
  let s: BufferState = {
    index: -1,
    kind: 'idle',
    frames: Array.from({ length: input.frames }, () => ({ state: 'empty' }) as Frame),
    frame: null,
    hardFaults: 0,
    softFaults: 0,
    reads: 0,
    writes: 0,
    syncWrites: 0,
    wait: 0,
    prefetchUsed: 0,
    prefetchWasted: 0,
  };
  let tick = 0;
  const steps: Step<BufferState, StringKey>[] = [];
  const push = (
    patch: Partial<BufferState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    for (const fr of s.frames) Object.freeze(fr);
    Object.freeze(s.frames);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const setFrame = (f: number, fr: Frame) => s.frames.map((x, i) => (i === f ? fr : x));
  const freeCount = () => s.frames.filter((f) => f.state !== 'resident').length;
  const find = (page: number, state: 'resident' | 'free') =>
    s.frames.findIndex((f) => f.state === state && (f as { page: number }).page === page);

  /** LRU victim among resident frames, never one of `protect`. */
  const victim = (protect: ReadonlySet<number>): number => {
    let v = -1;
    s.frames.forEach((f, i) => {
      if (f.state !== 'resident' || protect.has(f.page)) return;
      if (v < 0 || f.last < (s.frames[v] as { last: number }).last) v = i;
    });
    return v;
  };
  /** Frame for a new page: an empty one, else the oldest free one, else null (a victim is needed). */
  const takeFree = (): number | null => {
    const empty = s.frames.findIndex((f) => f.state === 'empty');
    if (empty >= 0) return empty;
    let best = -1;
    s.frames.forEach((f, i) => {
      if (
        f.state === 'free' &&
        (best < 0 || f.freedAt < (s.frames[best] as { freedAt: number }).freedAt)
      )
        best = i;
    });
    return best >= 0 ? best : null;
  };
  const wasted = (fr: Frame) => (fr.state === 'resident' && fr.untouchedPrefetch ? 1 : 0);

  push(
    {},
    input.refs.length === 0
      ? 'step.empty'
      : mode !== 'pool'
        ? 'step.startPlain'
        : // a pool target of 0: the daemon never runs, so this is plain demand paging
          P === 0
          ? 'step.startPoolNone'
          : 'step.startPool',
    { frames: input.frames, pool: P, n },
    [],
  );
  // nothing to run: the empty-string step is the whole trace (no separate summary)
  if (refs.length === 0) return steps;

  refs.forEach((ref, index) => {
    const p = ref.page;
    const protect = new Set<number>();
    const rf = find(p, 'resident');
    if (rf >= 0) {
      const fr = s.frames[rf] as Extract<Frame, { state: 'resident' }>;
      const first = fr.untouchedPrefetch;
      push(
        {
          index,
          kind: 'hit',
          frame: rf,
          frames: setFrame(rf, {
            ...fr,
            dirty: fr.dirty || ref.write,
            last: ++tick,
            untouchedPrefetch: false,
          }),
          prefetchUsed: s.prefetchUsed + (first ? 1 : 0),
        },
        first ? 'step.hitPrefetched' : 'step.hit',
        { i: index + 1, p, f: rf },
        ['hit'],
      );
      return;
    }
    const ff = find(p, 'free');
    if (ff >= 0) {
      push(
        {
          index,
          kind: 'reclaim',
          frame: ff,
          frames: setFrame(ff, {
            state: 'resident',
            page: p,
            dirty: ref.write,
            last: ++tick,
            untouchedPrefetch: false,
          }),
          softFaults: s.softFaults + 1,
          // A prefetched page rescued from the free list was useful after all.
          prefetchUsed:
            s.prefetchUsed +
            ((s.frames[ff] as { untouchedPrefetch: boolean }).untouchedPrefetch ? 1 : 0),
        },
        'step.reclaim',
        { i: index + 1, p, f: ff },
        ['reclaim'],
      );
    } else {
      push(
        { index, kind: 'fault', frame: null, hardFaults: s.hardFaults + 1 },
        'step.fault',
        { i: index + 1, p },
        ['fault'],
      );
      /** Bring one page into memory; returns the frame or -1 if no frame can be made available. */
      const place = (page: number, extra: boolean, last: number, dirty: boolean): number => {
        let f = takeFree();
        // Read-ahead is speculative: it only uses frames that are empty or free, and never evicts.
        if (f === null && extra) return -1;
        if (f === null) {
          const v = victim(protect);
          if (v < 0) return -1;
          const fr = s.frames[v] as Extract<Frame, { state: 'resident' }>;
          if (fr.dirty) {
            push(
              {
                kind: 'write',
                frame: v,
                writes: s.writes + 1,
                syncWrites: s.syncWrites + 1,
                wait: s.wait + COST.write,
              },
              'step.syncWrite',
              { v: fr.page, f: v },
              ['alloc-victim', 'sync-write'],
            );
          }
          push(
            {
              kind: 'alloc',
              frame: v,
              frames: setFrame(v, { state: 'empty' }),
              prefetchWasted: s.prefetchWasted + wasted(fr),
            },
            'step.allocVictim',
            { v: fr.page, f: v },
            ['alloc-victim'],
          );
          f = v;
        } else if (!extra) {
          const old = s.frames[f]!;
          push(
            {
              kind: 'alloc',
              frame: f,
              prefetchWasted:
                s.prefetchWasted + (old.state === 'free' && old.untouchedPrefetch ? 1 : 0),
            },
            old.state === 'free' ? 'step.allocFreeOld' : 'step.allocFree',
            { f, v: old.state === 'free' ? old.page : -1 },
            ['alloc-free'],
          );
        }
        // Read-ahead takes its frame within its own step (Fix16 M-U15-02): no separate allocation
        // step that would light the fault handler's take_free_frame(). A free-list frame it takes
        // loses the page it still held; if that page was itself read ahead and never used, it
        // was a wasted prefetch.
        const before = s.frames[f]!;
        const takenFromFree = extra && before.state === 'free';
        const wastedOld = takenFromFree && before.untouchedPrefetch ? 1 : 0;
        protect.add(page);
        const cost = extra ? COST.extra : COST.read;
        push(
          {
            kind: extra ? 'prefetch' : 'read',
            frame: f,
            frames: setFrame(f, {
              state: 'resident',
              page,
              dirty,
              last,
              untouchedPrefetch: extra,
            }),
            reads: s.reads + 1,
            wait: s.wait + cost,
            prefetchWasted: s.prefetchWasted + wastedOld,
          },
          !extra
            ? 'step.read'
            : !takenFromFree
              ? 'step.prefetch'
              : wastedOld
                ? 'step.prefetchOldWasted'
                : 'step.prefetchOld',
          { p: page, f, v: takenFromFree ? (before as { page: number }).page : -1 },
          [extra ? 'prefetch' : 'read'],
        );
        return f;
      };
      const t = ++tick;
      const placed = place(p, false, t, ref.write);
      // Read-ahead: the next pages, as long as a frame can be made available without touching
      // the pages of this fault.
      if (placed >= 0) {
        for (let j = 1; j <= n && p + j <= LIMITS.maxPage; j++) {
          const q = p + j;
          if (find(q, 'resident') >= 0) continue;
          if (find(q, 'free') >= 0) continue;
          if (place(q, true, t - 0.5 - 0.01 * j, false) < 0) {
            // say why read-ahead stops short of its depth (Fix16 S-U15-V-01)
            push({ kind: 'prefetch', frame: null }, 'step.prefetchStop', { q }, ['prefetch']);
            break;
          }
        }
      }
    }
    // Background daemon: keep `P` frames free.
    while (P > 0 && freeCount() < P) {
      const v = victim(new Set([p]));
      if (v < 0) break;
      const fr = s.frames[v] as Extract<Frame, { state: 'resident' }>;
      push(
        {
          kind: 'daemon',
          frame: v,
          frames: setFrame(v, {
            state: 'free',
            page: fr.page,
            freedAt: ++tick,
            untouchedPrefetch: fr.untouchedPrefetch,
          }),
          writes: s.writes + (fr.dirty ? 1 : 0),
        },
        fr.dirty ? 'step.daemonDirty' : 'step.daemonClean',
        { v: fr.page, f: v },
        ['daemon'],
      );
    }
  });
  push(
    { kind: 'done', frame: null },
    'step.done',
    { faults: s.hardFaults, soft: s.softFaults, wait: s.wait },
    [],
  );
  return steps;
}

export interface BufferMetrics {
  refs: number;
  hardFaults: number;
  softFaults: number;
  reads: number;
  writes: number;
  syncWrites: number;
  wait: number;
  prefetchUsed: number;
  prefetchWasted: number;
  /** Prefetched pages still unreferenced when the run ends (resident or on the free list). */
  prefetchPending: number;
}

export function metrics(trace: Trace<BufferState, StringKey>): BufferMetrics {
  const s = trace[trace.length - 1]!.state;
  return {
    refs: s.index + 1,
    hardFaults: s.hardFaults,
    softFaults: s.softFaults,
    reads: s.reads,
    writes: s.writes,
    syncWrites: s.syncWrites,
    wait: s.wait,
    prefetchUsed: s.prefetchUsed,
    prefetchWasted: s.prefetchWasted,
    prefetchPending: s.frames.filter(
      (f) => (f.state === 'resident' || f.state === 'free') && f.untouchedPrefetch,
    ).length,
  };
}

/** The same reference string under four configurations, for the comparison table. */
export function compare(
  input: BufferInput,
): { id: string; input: BufferInput; metrics: BufferMetrics }[] {
  const norm = normalize(input);
  const pool = Math.max(1, norm.pool || 1);
  const prefetch = Math.max(1, norm.prefetch || 2);
  const configs: [string, BufferInput][] = [
    ['plain', { ...norm, mode: 'plain', prefetch: 0 }],
    ['pool', { ...norm, mode: 'pool', pool, prefetch: 0 }],
    ['prefetch', { ...norm, mode: 'plain', prefetch }],
    ['both', { ...norm, mode: 'pool', pool, prefetch }],
  ];
  return configs.map(([id, c]) => {
    const input2 = normalize(c);
    return { id, input: input2, metrics: metrics(simulate(input2)) };
  });
}
