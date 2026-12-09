import { createRng } from '@/engine/rng';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

type EventKey = Extract<StringKey, `ev.${string}`>;

/*
 * Two threads, two locks (T1: a then b, T2: b then a), using trylock with back-off:
 *   lock first; if the second lock is taken, release the first, wait a back-off time, start over.
 * Both threads act in the same tick (decisions use the lock state at the start of the tick). When
 * both want the same free lock, the lower-numbered thread wins.
 *  - fixed:      the back-off is always 1 tick → the threads stay in lock step: livelock.
 *  - random:     back-off drawn from a seeded generator (0–3 ticks) → symmetry breaks quickly.
 *  - asymmetric: T2 backs off one tick longer than T1 → symmetry broken by design.
 */

export const MODES = ['fixed', 'random', 'asymmetric'] as const;
export type Mode = (typeof MODES)[number];

export const LIMITS = { maxTicks: 40, maxSeed: 9999 } as const;

export type Phase = 'start' | 'try' | 'release' | 'backoff' | 'work' | 'drop' | 'done';

export interface ThreadState {
  phase: Phase;
  /** Locks held: first, second. */
  heldFirst: boolean;
  heldSecond: boolean;
  /** Remaining back-off ticks. */
  wait: number;
  /** Failed attempts so far. */
  failures: number;
}

export interface LiveState {
  tick: number;
  threads: readonly [ThreadState, ThreadState];
  /** Owner of lock a and b (thread index or null). */
  owner: readonly [number | null, number | null];
  /** Phase of each thread in each tick so far. */
  history: readonly (readonly [Phase, Phase])[];
  /** The exact same situation occurred before: with a deterministic mode it repeats forever. */
  repeating: boolean;
  /** Stopped at the tick limit without finishing and without a proven repeat (random mode). */
  truncated: boolean;
  /** Tick (0-based, as in the narration and the timeline) in which each thread finished. */
  finished: readonly [number | null, number | null];
  /** What each thread did in the tick that led to this state (both act at once). */
  events: readonly { key: EventKey; who: string }[];
}

const lockOf = (thread: 0 | 1, which: 'first' | 'second'): 0 | 1 =>
  (which === 'first' ? thread : 1 - thread) as 0 | 1;

const fresh = (): ThreadState => ({
  phase: 'start',
  heldFirst: false,
  heldSecond: false,
  wait: 0,
  failures: 0,
});

export function backoffOf(mode: Mode, thread: 0 | 1, rng: ReturnType<typeof createRng>): number {
  switch (mode) {
    case 'fixed':
      return 1;
    case 'asymmetric':
      return thread === 0 ? 1 : 2;
    case 'random':
      return rng.int(0, 3);
  }
}

export function normalizeSeed(seed: number): number {
  return Math.max(0, Math.min(LIMITS.maxSeed, Number.isFinite(seed) ? Math.round(seed) : 0));
}

/** Code mark per event; a full Record, so a new `ev.*` key without a mark fails to compile. */
const EVENT_MARK: Record<EventKey, string> = {
  'ev.idle': 'loop',
  'ev.first': 'lock',
  'ev.firstBusy': 'lock',
  'ev.second': 'trylock',
  'ev.fail': 'trylock',
  'ev.release': 'giveway',
  'ev.releaseRetry': 'giveway',
  'ev.wait': 'backoff',
  'ev.work': 'work',
  'ev.done': 'done',
};

export function simulate(mode: Mode, seedRaw: number): Trace<LiveState, StringKey> {
  const rng = createRng(normalizeSeed(seedRaw));
  let threads: [ThreadState, ThreadState] = [fresh(), fresh()];
  const owner: [number | null, number | null] = [null, null];
  const history: [Phase, Phase][] = [];
  const finished: [number | null, number | null] = [null, null];
  const seen = new Set<string>();
  // failures only count up, so they are not part of the situation that repeats
  const key = () => JSON.stringify([threads.map(({ failures: _f, ...rest }) => rest), owner]);
  const snapshot = (
    tick: number,
    repeating: boolean,
    truncated = false,
    events: readonly { key: EventKey; thread: number }[] = [],
  ): LiveState => ({
    tick,
    threads: [{ ...threads[0] }, { ...threads[1] }],
    owner: [owner[0], owner[1]],
    history: history.map((h) => [h[0], h[1]] as [Phase, Phase]),
    repeating,
    truncated,
    finished: [finished[0], finished[1]],
    events: events.map((e) => ({ key: e.key, who: `T${e.thread + 1}` })),
  });
  const steps: Step<LiveState, StringKey>[] = [
    {
      state: snapshot(0, false),
      narration: {
        key: 'start',
        params: { mode: mode === 'fixed' ? 0 : mode === 'random' ? 1 : 2 },
      },
      marks: [],
    },
  ];
  seen.add(key());
  for (let tick = 0; tick < LIMITS.maxTicks; tick++) {
    if (threads.every((t) => t.phase === 'done')) break;
    const before = owner.slice() as [number | null, number | null];
    const next: [ThreadState, ThreadState] = [{ ...threads[0] }, { ...threads[1] }];
    const events: { key: EventKey; thread: number }[] = [];
    // Phase 1: who wants which free lock at the start of the tick?
    const wants: ([0 | 1, 'first' | 'second'] | null)[] = ([0, 1] as const).map((th) => {
      const t = threads[th];
      if (t.phase === 'start') return [lockOf(th, 'first'), 'first'] as [0 | 1, 'first'];
      if (t.phase === 'try') return [lockOf(th, 'second'), 'second'] as [0 | 1, 'second'];
      return null;
    });
    const winner = new Map<number, number>(); // lock → thread
    ([0, 1] as const).forEach((th) => {
      const w = wants[th];
      if (w && before[w[0]] === null && !winner.has(w[0])) winner.set(w[0], th);
    });
    ([0, 1] as const).forEach((th) => {
      const t = threads[th];
      const n = next[th];
      switch (t.phase) {
        case 'start': {
          const lock = lockOf(th, 'first');
          if (winner.get(lock) === th) {
            owner[lock] = th;
            n.heldFirst = true;
            n.phase = 'try';
            events.push({ key: 'ev.first', thread: th });
          } else {
            events.push({ key: 'ev.firstBusy', thread: th });
          }
          break;
        }
        case 'try': {
          const lock = lockOf(th, 'second');
          if (winner.get(lock) === th) {
            owner[lock] = th;
            n.heldSecond = true;
            n.phase = 'work';
            events.push({ key: 'ev.second', thread: th });
          } else {
            n.failures++;
            n.phase = 'release';
            events.push({ key: 'ev.fail', thread: th });
          }
          break;
        }
        case 'release': {
          owner[lockOf(th, 'first')] = null;
          n.heldFirst = false;
          n.wait = backoffOf(mode, th, rng);
          n.phase = n.wait > 0 ? 'backoff' : 'start';
          // a zero-tick back-off retries at once, so do not say it backs off
          events.push({ key: n.wait > 0 ? 'ev.release' : 'ev.releaseRetry', thread: th });
          break;
        }
        case 'backoff': {
          n.wait = Math.max(0, t.wait - 1);
          if (n.wait === 0) n.phase = 'start';
          events.push({ key: 'ev.wait', thread: th });
          break;
        }
        case 'work':
          n.phase = 'drop';
          events.push({ key: 'ev.work', thread: th });
          break;
        case 'drop':
          owner[lockOf(th, 'second')] = null;
          owner[lockOf(th, 'first')] = null;
          n.heldFirst = false;
          n.heldSecond = false;
          n.phase = 'done';
          finished[th] = tick; // the tick the narration and the timeline column name
          events.push({ key: 'ev.done', thread: th });
          break;
        case 'done':
          break;
      }
    });
    history.push([threads[0].phase, threads[1].phase]);
    threads = next;
    const k = key();
    const repeating = mode !== 'random' && seen.has(k) && !threads.some((t) => t.phase === 'done');
    seen.add(k);
    const truncated =
      !repeating && tick + 1 === LIMITS.maxTicks && !threads.every((t) => t.phase === 'done');
    const main =
      events.find((e) => e.key === 'ev.fail') ??
      events.find((e) => e.key === 'ev.done') ??
      events[0];
    steps.push({
      state: snapshot(tick + 1, repeating, truncated, events),
      narration: main
        ? { key: main.key, params: { who: `T${main.thread + 1}`, tick } }
        : { key: 'ev.idle', params: { tick } },
      // Highlight what the threads did this tick (thread 2 runs the mirror image of the code shown).
      // Once the state repeats, the loop line (which explains the lock-step) is lit as well.
      marks: [
        ...new Set([
          ...events.map((e) => EVENT_MARK[e.key]),
          ...(repeating || events.length === 0 ? ['loop'] : []),
        ]),
      ],
    });
    if (repeating) break;
  }
  return steps;
}

/**
 * Why a run stopped at the tick limit (L-U12-06): still colliding, or already clear — one thread has
 * finished, or one holds both locks — so nothing blocks the rest and it would finish soon.
 */
export type Truncation =
  | { kind: 'colliding' }
  | { kind: 'oneDone'; done: string; left: string }
  | { kind: 'holdsBoth'; who: string };

export function truncation(state: LiveState): Truncation {
  const name = (i: number) => `T${i + 1}`;
  const doneIdx = state.finished.findIndex((f) => f !== null);
  if (doneIdx >= 0) return { kind: 'oneDone', done: name(doneIdx), left: name(1 - doneIdx) };
  const holder = state.threads.findIndex((th) => th.heldFirst && th.heldSecond);
  if (holder >= 0) return { kind: 'holdsBoth', who: name(holder) };
  return { kind: 'colliding' };
}

export interface LiveMetrics {
  failures: number;
  finished: readonly [number | null, number | null];
  /** A repeat was proven (the threads can never finish). */
  livelock: boolean;
  /** Stopped at the tick limit without finishing and without a proven repeat. */
  truncated: boolean;
  ticks: number;
}

export function metrics(trace: Trace<LiveState, StringKey>): LiveMetrics {
  const last = trace[trace.length - 1]!.state;
  return {
    failures: last.threads[0].failures + last.threads[1].failures,
    finished: last.finished,
    livelock: last.repeating,
    truncated: last.truncated,
    ticks: last.tick,
  };
}
