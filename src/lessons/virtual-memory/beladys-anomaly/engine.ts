import { createRng } from '@/engine/rng';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Page-fault counts as a function of the number of frames, for three replacement policies:
 *   FIFO – evict the page that has been in memory longest (not a stack algorithm)
 *   LRU  – evict the least recently used page (stack algorithm)
 *   OPT  – evict the page whose next use is farthest away; ties between pages that are never used
 *          again are broken by page number so that the priority is one fixed total order, which is
 *          what makes OPT a stack algorithm
 * A stack algorithm satisfies the inclusion property: after every reference, the set of pages in
 * memory with k frames is a subset of the set with k + 1 frames. Belady’s anomaly is impossible then.
 *
 * The functions here are self-contained (no dependency on the page-replacement lesson); the tests
 * check them against that lesson’s engine.
 */

export const ALGORITHMS = ['fifo', 'lru', 'opt'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

export const LIMITS = {
  maxRefs: 40,
  maxPage: 99,
  maxFrames: 8,
  minFrames: 1,
} as const;

export interface RunResult {
  faults: number;
  /** Per reference: whether it faulted. */
  fault: boolean[];
  /** Per reference: whether a page had to be evicted (a fault with all frames full). */
  evicted: boolean[];
  /** Per reference: sorted pages in memory after it. */
  sets: number[][];
  /** Per reference: the same pages in eviction order, the next victim first. */
  orders: number[][];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalizePages(pages: readonly number[]): number[] {
  return pages.slice(0, LIMITS.maxRefs).map((p) => clampInt(p, 0, LIMITS.maxPage));
}

/** "1 2 3 4 1 2 5" → pages; invalid tokens are skipped. */
export function parsePages(text: string): number[] {
  const out: number[] = [];
  for (const tok of text.split(/[\s,;]+/)) if (/^\d{1,2}$/.test(tok)) out.push(Number(tok));
  return out;
}

export const formatPages = (pages: readonly number[]) => pages.join(' ');

export function run(algo: Algorithm, rawPages: readonly number[], frames: number): RunResult {
  const pages = normalizePages(rawPages);
  const k = clampInt(frames, LIMITS.minFrames, LIMITS.maxFrames);
  // next[i] = index of the next reference to the same page after i (Infinity if none), so OPT
  // does not rescan the string at every fault.
  const next = new Array<number>(pages.length).fill(Infinity);
  const seen = new Map<number, number>();
  for (let i = pages.length - 1; i >= 0; i--) {
    next[i] = seen.get(pages[i]!) ?? Infinity;
    seen.set(pages[i]!, i);
  }
  // Resident pages with the bookkeeping each policy needs.
  const mem: { page: number; loaded: number; last: number; next: number }[] = [];
  const fault: boolean[] = [];
  const evicted: boolean[] = [];
  const sets: number[][] = [];
  const orders: number[][] = [];
  let faults = 0;
  pages.forEach((page, i) => {
    const hit = mem.find((m) => m.page === page);
    if (hit) {
      hit.last = i;
      hit.next = next[i]!;
      fault.push(false);
      evicted.push(false);
    } else {
      faults++;
      fault.push(true);
      evicted.push(mem.length >= k);
      if (mem.length >= k) {
        let v = 0;
        for (let m = 1; m < mem.length; m++) {
          const a = mem[m]!;
          const b = mem[v]!;
          const worse =
            algo === 'fifo'
              ? a.loaded < b.loaded
              : algo === 'lru'
                ? a.last < b.last
                : a.next > b.next || (a.next === b.next && a.page > b.page);
          if (worse) v = m;
        }
        mem.splice(v, 1);
      }
      mem.push({ page, loaded: i, last: i, next: next[i]! });
    }
    sets.push(mem.map((m) => m.page).sort((x, y) => x - y));
    orders.push(
      [...mem]
        .sort((a, b) =>
          algo === 'fifo'
            ? a.loaded - b.loaded
            : algo === 'lru'
              ? a.last - b.last
              : a.next === b.next
                ? b.page - a.page
                : b.next - a.next,
        )
        .map((m) => m.page),
    );
  });
  return { faults, fault, evicted, sets, orders };
}

/** Fault counts for 1 … maxFrames frames. */
export function faultCurve(algo: Algorithm, pages: readonly number[], maxFrames: number): number[] {
  const n = clampInt(maxFrames, 1, LIMITS.maxFrames);
  return Array.from({ length: n }, (_, i) => run(algo, pages, i + 1).faults);
}

/** Frame counts k (2 …) at which the curve goes up compared with k − 1. */
export function anomalyFrames(curve: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < curve.length; i++) if (curve[i]! > curve[i - 1]!) out.push(i + 1);
  return out;
}

export interface InclusionState {
  /** Frames of the smaller memory; the larger one has k + 1. */
  k: number;
  index: number;
  page: number | null;
  small: number[];
  big: number[];
  /** The same sets in eviction order (next victim first): FIFO arrival order, LRU recency, OPT. */
  smallOrder: number[];
  bigOrder: number[];
  smallFault: boolean;
  bigFault: boolean;
  /** Pages in the k-frame memory that are missing from the (k + 1)-frame memory. */
  violation: number[];
  smallFaults: number;
  bigFaults: number;
}

/** Step through the references, comparing memory with k frames and with k + 1 frames. */
export function inclusionTrace(
  algo: Algorithm,
  rawPages: readonly number[],
  k: number,
): Trace<InclusionState, StringKey> {
  const pages = normalizePages(rawPages);
  const kk = clampInt(k, LIMITS.minFrames, LIMITS.maxFrames - 1);
  const small = run(algo, pages, kk);
  const big = run(algo, pages, kk + 1);
  const steps: Step<InclusionState, StringKey>[] = [
    {
      state: {
        k: kk,
        index: -1,
        page: null,
        small: [],
        big: [],
        smallOrder: [],
        bigOrder: [],
        smallFault: false,
        bigFault: false,
        violation: [],
        smallFaults: 0,
        bigFaults: 0,
      },
      narration: {
        key: pages.length === 0 ? 'step.empty' : 'step.start',
        params: { n: kk, k: kk, k1: kk + 1 },
      },
      marks: [],
    },
  ];
  let sf = 0;
  let bf = 0;
  pages.forEach((page, i) => {
    sf += small.fault[i] ? 1 : 0;
    bf += big.fault[i] ? 1 : 0;
    const s = small.sets[i]!;
    const b = big.sets[i]!;
    const violation = s.filter((p) => !b.includes(p));
    const key: StringKey =
      violation.length > 0
        ? // the larger memory faults on this very reference: say so, not only “may fault” (one extra
          // fault is not yet the anomaly; that needs the totals to rise)
          big.fault[i] && !small.fault[i]
          ? 'step.bigFaultViolation'
          : 'step.violation'
        : small.fault[i] && big.fault[i]
          ? 'step.bothFault'
          : small.fault[i]
            ? 'step.smallFault'
            : big.fault[i]
              ? 'step.bigFault'
              : 'step.bothHit';
    steps.push({
      state: {
        k: kk,
        index: i,
        page,
        small: s,
        big: b,
        smallOrder: small.orders[i]!,
        bigOrder: big.orders[i]!,
        smallFault: small.fault[i]!,
        bigFault: big.fault[i]!,
        violation,
        smallFaults: sf,
        bigFaults: bf,
      },
      narration: {
        key,
        params: {
          i: i + 1,
          p: page,
          k: kk,
          k1: kk + 1,
          miss: violation,
          n: violation.length,
          sf,
          bf,
        },
      },
      marks: [
        small.evicted[i] || big.evicted[i]
          ? `${algo}-evict`
          : small.fault[i] || big.fault[i]
            ? 'load'
            : algo === 'lru'
              ? 'lru-touch'
              : 'hit',
      ],
    });
  });
  return steps;
}

/** First step at which the inclusion property fails for (algo, pages, k), or null. */
export function firstViolation(
  algo: Algorithm,
  pages: readonly number[],
  k: number,
): number | null {
  const t = inclusionTrace(algo, pages, k);
  const s = t.find((x) => x.state.violation.length > 0);
  return s ? s.state.index : null;
}

export interface Found {
  pages: number[];
  /** Frame counts where FIFO faults more than with one frame fewer. */
  at: number[];
  attempts: number;
}

// Anomalies are rare in random strings (well under 1 %), so the search uses long strings over
// many pages, where they are most common, and many attempts.
export const SEARCH = { length: 40, alphabet: 10, maxFrames: 8, maxAttempts: 20000 } as const;

/** Deterministic search for a reference string on which FIFO shows Belady’s anomaly. */
export function findAnomaly(seed: number): Found | null {
  const rng = createRng(seed);
  for (let attempt = 1; attempt <= SEARCH.maxAttempts; attempt++) {
    const pages = Array.from({ length: SEARCH.length }, () => rng.int(1, SEARCH.alphabet));
    const at = anomalyFrames(faultCurve('fifo', pages, SEARCH.maxFrames));
    if (at.length > 0) return { pages, at, attempts: attempt };
  }
  return null;
}

export interface Experiment {
  strings: number;
  length: number;
  alphabet: number;
  maxFrames: number;
  /** Strings with at least one anomaly, per algorithm. */
  anomalous: Record<Algorithm, number>;
}

export const EXPERIMENT = {
  strings: 3000,
  length: 40,
  alphabet: 10,
  maxFrames: 8,
  seed: 2024,
} as const;

export function experiment(): Experiment {
  const rng = createRng(EXPERIMENT.seed);
  const anomalous: Record<Algorithm, number> = { fifo: 0, lru: 0, opt: 0 };
  for (let n = 0; n < EXPERIMENT.strings; n++) {
    const pages = Array.from({ length: EXPERIMENT.length }, () => rng.int(1, EXPERIMENT.alphabet));
    for (const a of ALGORITHMS)
      if (anomalyFrames(faultCurve(a, pages, EXPERIMENT.maxFrames)).length > 0) anomalous[a]++;
  }
  return { ...EXPERIMENT, anomalous };
}
