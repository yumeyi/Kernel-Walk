import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Variable-partition contiguous allocation. Memory is a list of segments (holes and allocated
 * blocks). Policies:
 *  - first: the lowest-address hole that is big enough.
 *  - best:  the smallest hole that is big enough (ties → lowest address).
 *  - worst: the largest hole (ties → lowest address).
 *  - next:  like first fit, but the search starts where the previous allocation ended and wraps
 *           around (first hole whose start is at or after that address).
 * A request is rounded up to a multiple of `granularity`; the rounding is internal fragmentation.
 * A free coalesces with neighboring holes. Compaction slides every block to the low end in
 * address order (it keeps the original order of the blocks).
 */

export const POLICIES = ['first', 'best', 'worst', 'next'] as const;
export type Policy = (typeof POLICIES)[number];

export const LIMITS = {
  maxMemory: 4000,
  minMemory: 16,
  maxActions: 60,
  maxSegments: 40,
  granularities: [1, 4, 8, 16] as const,
} as const;

export interface Segment {
  start: number;
  size: number;
  /** Owner label ("P1", "X2") or null for a hole. */
  owner: string | null;
  /** Size originally requested (differs from `size` by the internal fragmentation). */
  requested: number;
}

export type Action =
  { kind: 'alloc'; id: string; size: number } | { kind: 'free'; id: string } | { kind: 'compact' };

export interface MemInput {
  policy: Policy;
  granularity: number;
  /** Initial layout from low to high addresses: size and owner (null = hole). */
  layout: { size: number; owner: string | null }[];
  actions: Action[];
}

export interface MemState {
  segments: readonly Segment[];
  total: number;
  /** End address of the latest allocation (next-fit pointer). */
  pointer: number;
  /** Segment (by start address) touched by the latest action, for highlighting. */
  touched: number | null;
  failures: number;
  /** The latest action failed. */
  failed: 'none' | 'fragmented' | 'full' | 'invalid';
}

/** The block an allocation reserves: the request rounded up to the unit, capped at the whole memory. */
export function roundedNeed(size: number, granularity: number, total: number): number {
  const s = clampInt(size, 1, total);
  // rounding up must not ask for more than the whole memory
  return Math.min(Math.ceil(s / granularity) * granularity, total);
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalizeGranularity(g: number): number {
  return (LIMITS.granularities as readonly number[]).includes(g) ? g : 1;
}

export function buildSegments(layout: MemInput['layout']): Segment[] {
  let start = 0;
  const out: Segment[] = [];
  for (const l of layout.slice(0, LIMITS.maxSegments)) {
    const size = clampInt(l.size, 1, LIMITS.maxMemory);
    if (start + size > LIMITS.maxMemory) break;
    const prev = out[out.length - 1];
    if (l.owner === null && prev && prev.owner === null) prev.size += size;
    else out.push({ start, size, owner: l.owner, requested: size });
    start += size;
  }
  return out.length ? out : [{ start: 0, size: LIMITS.minMemory, owner: null, requested: 0 }];
}

export function holes(segments: readonly Segment[]): Segment[] {
  return segments.filter((s) => s.owner === null);
}

export interface MemMetrics {
  total: number;
  used: number;
  free: number;
  largestHole: number;
  holes: number;
  blocks: number;
  /** free − largest hole: free memory that cannot serve a request as big as the largest hole… */
  externalFragmentation: number;
  /** Bytes reserved beyond what was requested. */
  internalFragmentation: number;
}

export function metricsOf(state: MemState): MemMetrics {
  const hs = holes(state.segments);
  const blocks = state.segments.filter((s) => s.owner !== null);
  const free = hs.reduce((a, h) => a + h.size, 0);
  const largest = hs.reduce((a, h) => Math.max(a, h.size), 0);
  return {
    total: state.total,
    used: state.total - free,
    free,
    largestHole: largest,
    holes: hs.length,
    blocks: blocks.length,
    externalFragmentation: free - largest,
    internalFragmentation: blocks.reduce((a, b) => a + (b.size - b.requested), 0),
  };
}

/**
 * Next fit's rover: the first hole, in address order, that ends after the pointer, i.e. the hole
 * that contains the pointer or the first one after it. The search starts there and wraps around.
 */
export function nextFitFrom<H extends { start: number; size: number }>(
  hs: readonly H[],
  pointer: number,
): H | undefined {
  return hs.find((h) => h.start + h.size > pointer) ?? hs[0];
}

/** Narration of an allocation by first, best or worst fit: each says why it chose that hole. */
const ALLOC_KEY = { first: 'n.allocFirst', best: 'n.allocBest', worst: 'n.allocWorst' } as const;
const EXACT_KEY = {
  first: 'n.allocFirstExact',
  best: 'n.allocBestExact',
  worst: 'n.allocWorstExact',
} as const;

function pickHole(policy: Policy, segments: readonly Segment[], need: number, pointer: number) {
  const fits = holes(segments).filter((h) => h.size >= need);
  if (fits.length === 0) return null;
  switch (policy) {
    case 'first':
      return fits[0]!;
    case 'best':
      return fits.reduce((b, h) => (h.size < b.size ? h : b));
    case 'worst':
      return fits.reduce((b, h) => (h.size > b.size ? h : b));
    case 'next':
      return nextFitFrom(fits, pointer)!;
  }
}

function coalesce(segments: Segment[]): Segment[] {
  const out: Segment[] = [];
  for (const s of segments) {
    const prev = out[out.length - 1];
    if (prev && prev.owner === null && s.owner === null) prev.size += s.size;
    else out.push({ ...s });
  }
  return out;
}

export interface Transition {
  state: MemState;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks: string[];
}

export function applyAction(
  state: MemState,
  action: Action,
  policy: Policy,
  granularity: number,
): Transition {
  const base = { ...state, failed: 'none' as const, touched: null };
  if (action.kind === 'alloc') {
    const size = clampInt(action.size, 1, state.total);
    const need = roundedNeed(size, granularity, state.total);
    if (state.segments.some((s) => s.owner === action.id)) {
      return {
        state: { ...base, failed: 'invalid', failures: state.failures },
        narration: { key: 'n.dup', params: { id: action.id } },
        marks: [], // refused before allocate() runs
      };
    }
    const hole = pickHole(policy, state.segments, need, state.pointer);
    if (!hole) {
      const free = holes(state.segments).reduce((a, h) => a + h.size, 0);
      const fragmented = free >= need;
      return {
        state: {
          ...base,
          failures: state.failures + 1,
          failed: fragmented ? 'fragmented' : 'full',
        },
        narration: {
          key: fragmented ? 'n.failFragmented' : 'n.failFull',
          params: { id: action.id, size, need, free },
        },
        marks: ['fail'],
      };
    }
    const segments: Segment[] = [];
    for (const s of state.segments) {
      if (s !== hole) {
        segments.push(s);
        continue;
      }
      segments.push({ start: s.start, size: need, owner: action.id, requested: size });
      if (s.size > need) {
        segments.push({ start: s.start + need, size: s.size - need, owner: null, requested: 0 });
      }
    }
    return {
      state: {
        ...base,
        segments,
        pointer: hole.start + need,
        touched: hole.start,
        failures: state.failures,
      },
      narration: {
        key:
          policy !== 'next'
            ? hole.size === need
              ? EXACT_KEY[policy]
              : ALLOC_KEY[policy]
            : // the chosen hole ends at or before the pointer: the search wrapped around
              hole.start + hole.size <= state.pointer
              ? hole.size === need
                ? 'n.allocExactNextWrap'
                : 'n.allocNextWrap'
              : // the pointer lies inside the chosen hole: the search starts with that hole, which
                // begins below the pointer (Fix16 L-U13-01)
                hole.start < state.pointer
                ? hole.size === need
                  ? 'n.allocExactNextInside'
                  : 'n.allocNextInside'
                : hole.size === need
                  ? 'n.allocExactNext'
                  : 'n.allocNext',
        params: {
          from: state.pointer,
          // holes that were big enough (best and worst fit say they compared them)
          n: holes(state.segments).filter((h) => h.size >= need).length,
          id: action.id,
          size,
          need,
          at: hole.start,
          hole: hole.size,
          left: hole.size - need,
        },
      },
      marks: [policy, 'alloc'],
    };
  }
  if (action.kind === 'free') {
    const seg = state.segments.find((s) => s.owner === action.id);
    if (!seg) {
      return {
        state: { ...base, failed: 'invalid' },
        narration: { key: 'n.noFree', params: { id: action.id } },
        marks: [], // refused before release() runs
      };
    }
    const freed = state.segments.map((s) =>
      s === seg ? { ...s, owner: null, requested: 0 } : { ...s },
    );
    const segments = coalesce(freed);
    const merged = segments.find((s) => s.start <= seg.start && seg.start < s.start + s.size)!;
    // holes on both sides, or only on one
    const sides =
      (merged.start < seg.start ? 1 : 0) +
      (merged.start + merged.size > seg.start + seg.size ? 1 : 0);
    return {
      state: { ...base, segments, touched: merged.start },
      narration: {
        key: sides === 0 ? 'n.free' : sides === 2 ? 'n.freeMerge' : 'n.freeMergeOne',
        params: { id: action.id, size: seg.size, merged: merged.size },
      },
      marks: ['free'],
    };
  }
  // compact
  let at = 0;
  const moved = state.segments
    .filter((s) => s.owner !== null)
    .map((s) => {
      const out = { ...s, start: at };
      at += s.size;
      return out;
    });
  const segments: Segment[] = [...moved];
  if (at < state.total) {
    segments.push({ start: at, size: state.total - at, owner: null, requested: 0 });
  }
  const bytes = state.segments
    .filter((s) => s.owner !== null)
    .reduce((a, s, i) => a + (moved[i]!.start !== s.start ? s.size : 0), 0);
  // nothing moved: the layout (and the next-fit pointer) stay as they are, with no highlight
  if (bytes === 0)
    return {
      state: base,
      narration: {
        key:
          moved.length === 0
            ? 'n.compactEmpty'
            : at >= state.total
              ? 'n.compactFull'
              : 'n.compactNone',
        params: { moved: 0, hole: state.total - at },
      },
      marks: [],
    };
  return {
    state: { ...base, segments, pointer: 0, touched: at < state.total ? at : null },
    narration: {
      key: 'n.compact',
      params: { moved: bytes, hole: state.total - at },
    },
    marks: ['compact'],
  };
}

export function initialState(input: MemInput): MemState {
  const segments = buildSegments(input.layout);
  const total = segments.reduce((a, s) => a + s.size, 0);
  return { segments, total, pointer: 0, touched: null, failures: 0, failed: 'none' };
}

export function simulate(input: MemInput): Trace<MemState, StringKey> {
  const policy = POLICIES.includes(input.policy) ? input.policy : 'first';
  const granularity = normalizeGranularity(input.granularity);
  const start = initialState(input);
  return buildActionTrace<MemState, Action, StringKey>(
    { state: start, narration: { key: 'n.init', params: { total: start.total } }, marks: [] },
    input.actions.slice(0, LIMITS.maxActions),
    (state, action) => applyAction(state, action, policy, granularity),
  );
}

/** Run the same request list under every policy and report how many requests failed. */
export function comparePolicies(
  input: MemInput,
): { policy: Policy; failures: number; metrics: MemMetrics }[] {
  return POLICIES.map((policy) => {
    const trace = simulate({ ...input, policy });
    const last = trace[trace.length - 1]!.state;
    return { policy, failures: last.failures, metrics: metricsOf(last) };
  });
}

/**
 * Names that have held memory on any of these steps: a freed process keeps its name, so the next
 * new process gets a fresh one instead of reusing it.
 */
export function usedProcessIds(states: readonly MemState[]): string[] {
  return [...new Set(states.flatMap((s) => s.segments.flatMap((x) => (x.owner ? [x.owner] : []))))];
}

export function nextProcessId(state: MemState, taken: readonly string[] = []): string {
  const used = new Set([...state.segments.map((s) => s.owner), ...taken]);
  for (let i = 1; i < 100; i++) if (!used.has(`P${i}`)) return `P${i}`;
  return 'P99';
}
