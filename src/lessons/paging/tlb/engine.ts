import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * TLB simulator. Each reference names a process (A–D) and a page. A TLB hit costs one TLB lookup
 * plus one memory access; a miss costs the lookup plus a page-table read plus the data access
 * (single-level page table, as in the textbook EMAT formula).
 *
 * Without address-space identifiers (ASID) the whole TLB is flushed on every change of process;
 * with ASIDs entries of different processes coexist and are told apart by the ASID tag.
 */

export const POLICIES = ['fifo', 'lru'] as const;
export type Policy = (typeof POLICIES)[number];
export const SWITCH_MODES = ['flush', 'asid'] as const;
export type SwitchMode = (typeof SWITCH_MODES)[number];

export const PIDS = ['A', 'B', 'C', 'D'] as const;
export const LIMITS = { maxEntries: 8, maxRefs: 60, maxPage: 99, maxNs: 1000 } as const;

export interface Ref {
  pid: number; // index into PIDS
  page: number;
}

export interface TlbInput {
  entries: number;
  policy: Policy;
  mode: SwitchMode;
  tlbNs: number;
  memNs: number;
  refs: Ref[];
}

export interface Entry {
  pid: number;
  page: number;
  frame: number;
  loaded: number;
  last: number;
}

export interface TlbState {
  index: number;
  ref: Ref | null;
  /** Result of the latest reference. */
  outcome: 'start' | 'hit' | 'miss' | 'flush';
  entries: readonly (Entry | null)[];
  /** Slot touched on this step (hit slot, or the slot filled by a miss). */
  slot: number | null;
  evicted: Entry | null;
  hits: number;
  misses: number;
  flushes: number;
  /** Total time in ns. */
  time: number;
  /** Per-reference outcomes so far. */
  history: ('hit' | 'miss')[];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(i: TlbInput): TlbInput {
  return {
    entries: clampInt(i.entries, 1, LIMITS.maxEntries),
    policy: POLICIES.includes(i.policy) ? i.policy : 'lru',
    mode: SWITCH_MODES.includes(i.mode) ? i.mode : 'flush',
    tlbNs: clampInt(i.tlbNs, 0, LIMITS.maxNs),
    memNs: clampInt(i.memNs, 1, LIMITS.maxNs),
    refs: i.refs.slice(0, LIMITS.maxRefs).map((r) => ({
      pid: clampInt(r.pid, 0, PIDS.length - 1),
      page: clampInt(r.page, 0, LIMITS.maxPage),
    })),
  };
}

/**
 * "A1 A2 B1 3" → refs plus the tokens that were rejected (not an optional process letter A–D
 * followed by a page 0–maxPage), so the input panel can tell the learner what it ignored.
 * A bare number reuses the previous process (A at the start).
 */
export function parseRefsDetailed(text: string): { refs: Ref[]; rejected: string[] } {
  const refs: Ref[] = [];
  const rejected: string[] = [];
  let pid = 0;
  for (const tok of text.split(/[\s,;]+/)) {
    if (tok === '') continue;
    const m = /^([a-dA-D]?)(\d+)$/.exec(tok);
    const page = m ? Number(m[2]) : NaN;
    if (!m || page > LIMITS.maxPage) {
      rejected.push(tok);
      continue;
    }
    if (m[1]) pid = m[1].toUpperCase().charCodeAt(0) - 65;
    refs.push({ pid, page });
  }
  return { refs, rejected };
}

/** "A1 A2 B1 3" → refs; invalid tokens are skipped. */
export function parseRefs(text: string): Ref[] {
  return parseRefsDetailed(text).refs;
}

export function formatRefs(refs: readonly Ref[]): string {
  let prev = -1;
  return refs
    .map((r) => {
      const s = (r.pid === prev ? '' : PIDS[r.pid]!) + r.page;
      prev = r.pid;
      return s;
    })
    .join(' ');
}

/** The (arbitrary but fixed) frame a page resides in; the page table is not the point here. */
// Illustrative but one-to-one: different (process, page) pairs never share a frame number.
export const frameOf = (pid: number, page: number) => 128 + pid * (LIMITS.maxPage + 1) + page;

/** Theoretical effective memory-access time for hit ratio α (0–1). */
export function emat(alpha: number, tlbNs: number, memNs: number): number {
  const a = Math.max(0, Math.min(1, alpha));
  return a * (tlbNs + memNs) + (1 - a) * (tlbNs + 2 * memNs);
}

export function simulate(raw: TlbInput): Trace<TlbState, StringKey> {
  const input = normalize(raw);
  const { policy, mode } = input;
  let state: TlbState = {
    index: -1,
    ref: null,
    outcome: 'start',
    entries: Array.from({ length: input.entries }, () => null),
    slot: null,
    evicted: null,
    hits: 0,
    misses: 0,
    flushes: 0,
    time: 0,
    history: [],
  };
  const steps: Step<TlbState, StringKey>[] = [
    {
      state,
      narration: {
        key: input.refs.length === 0 ? 'step.empty' : 'step.start',
        params: { n: input.entries },
      },
      marks: [],
    },
  ];
  let currentPid: number | null = null;
  input.refs.forEach((ref, index) => {
    let entries = [...state.entries];
    if (mode === 'flush' && currentPid !== null && currentPid !== ref.pid) {
      const had = entries.some((e) => e !== null);
      entries = entries.map(() => null);
      state = {
        ...state,
        index: index - 1,
        outcome: 'flush',
        entries,
        slot: null,
        evicted: null,
        flushes: state.flushes + (had ? 1 : 0),
      };
      steps.push({
        state,
        narration: { key: 'step.flush', params: { from: PIDS[currentPid]!, to: PIDS[ref.pid]! } },
        marks: ['flush'],
      });
      // The flush snapshot must keep its empty table; the lookup below writes into a fresh copy.
      entries = [...entries];
    }
    currentPid = ref.pid;
    const hit = entries.findIndex(
      (e) => e !== null && e.page === ref.page && (mode === 'asid' ? e.pid === ref.pid : true),
    );
    if (hit >= 0) {
      entries[hit] = { ...entries[hit]!, last: index };
      state = {
        ...state,
        index,
        ref,
        outcome: 'hit',
        entries,
        slot: hit,
        evicted: null,
        hits: state.hits + 1,
        time: state.time + input.tlbNs + input.memNs,
        history: [...state.history, 'hit'],
      };
      steps.push({
        state,
        narration: {
          key: 'step.hit',
          params: { p: ref.page, f: entries[hit]!.frame, t: input.tlbNs + input.memNs },
        },
        marks: ['hit'],
      });
      return;
    }
    let slot = entries.findIndex((e) => e === null);
    let evicted: Entry | null = null;
    if (slot < 0) {
      slot = 0;
      for (let i = 1; i < entries.length; i++) {
        const a = entries[i]!;
        const b = entries[slot]!;
        const older = policy === 'lru' ? a.last < b.last : a.loaded < b.loaded;
        if (older) slot = i;
      }
      evicted = entries[slot]!;
    }
    const frame = frameOf(ref.pid, ref.page);
    entries[slot] = { pid: ref.pid, page: ref.page, frame, loaded: index, last: index };
    state = {
      ...state,
      index,
      ref,
      outcome: 'miss',
      entries,
      slot,
      evicted,
      misses: state.misses + 1,
      time: state.time + input.tlbNs + 2 * input.memNs,
      history: [...state.history, 'miss'],
    };
    steps.push({
      state,
      narration: {
        key: evicted ? 'step.missEvict' : 'step.miss',
        params: {
          p: ref.page,
          f: frame,
          t: input.tlbNs + 2 * input.memNs,
          ev: evicted ? `${PIDS[evicted.pid]}${evicted.page}` : '',
        },
      },
      marks: evicted ? ['miss', 'evict', 'fill'] : ['miss', 'fill'],
    });
  });
  return steps;
}

export interface TlbMetrics {
  refs: number;
  hits: number;
  misses: number;
  flushes: number;
  hitRatio: number;
  /** Measured average access time in ns. */
  average: number;
}

export function metrics(trace: Trace<TlbState, StringKey>): TlbMetrics {
  const s = trace[trace.length - 1]!.state;
  const refs = s.hits + s.misses;
  return {
    refs,
    hits: s.hits,
    misses: s.misses,
    flushes: s.flushes,
    hitRatio: refs === 0 ? 0 : s.hits / refs,
    average: refs === 0 ? 0 : s.time / refs,
  };
}
