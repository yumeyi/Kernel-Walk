import { buildActionTrace } from '@/engine/actionTrace';
import {
  exploreProgram,
  initialProgState,
  progOpText,
  runnable,
  stepProgram,
  type ProgExploration,
  type ProgOp,
  type ProgScenario,
  type ProgState,
  type SemKey,
} from '@/engine/semProgram';
import type { Trace } from '@/engine/trace';

/*
 * Two threads, two mutexes a and b (modeled as binary semaphores released only by their holder).
 *  - opposite: T1 takes a then b, T2 takes b then a → deadlock if each gets its first lock.
 *  - ordered:  both take a then b (a global lock order) → no circular wait.
 *  - trylock:  after the first lock the thread only *tries* the second; on failure it releases the
 *              first and starts over (breaks hold-and-wait, but may retry in lock step).
 */

export const SCENARIOS = ['opposite', 'ordered', 'trylock'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const LIMITS = { maxActions: 80 } as const;

const w = (sem: string): ProgOp => ({ kind: 'wait', sem });
const s = (sem: string): ProgOp => ({ kind: 'signal', sem });
// Same text as the C listing: code is not translated.
const WORK: ProgOp = { kind: 'work', label: 'use_both_resources();', tag: 'cs' };

function lockProgram(first: 'a' | 'b', second: 'a' | 'b', mode: 'block' | 'try'): ProgOp[] {
  if (mode === 'block') return [w(first), w(second), WORK, s(second), s(first)];
  return [
    w(first),
    { kind: 'tryWait', sem: second, fail: 6, text: `if (!trylock(&${second})) goto back_off;` },
    WORK,
    s(second),
    s(first),
    { kind: 'goto', to: 8, text: 'return;' },
    s(first), // back off: give up the first lock ...
    { kind: 'goto', to: 0, text: 'goto retry;' }, // ... and start over
  ];
}

/**
 * How a thread card lists operation `i`: like locks.c (lock / unlock, not the semaphore names
 * wait / signal), with the trylock version's labels, so every line reads literally.
 */
export function cardText(ops: readonly ProgOp[], i: number): string {
  const op = ops[i]!;
  const text =
    op.kind === 'wait'
      ? `lock(&${op.sem});`
      : op.kind === 'signal'
        ? `unlock(&${op.sem});`
        : progOpText(op);
  const tryVersion = ops.some((o) => o.kind === 'tryWait');
  if (tryVersion && i === 0) return `retry: ${text}`;
  const fail = ops.find((o) => o.kind === 'tryWait');
  if (fail?.kind === 'tryWait' && i === fail.fail) return `back_off: ${text}`;
  return text;
}

const CACHE = new Map<ScenarioId, ProgScenario>();
export function scenario(id: ScenarioId): ProgScenario {
  let c = CACHE.get(id);
  if (!c) {
    const mode = id === 'trylock' ? 'try' : 'block';
    c = {
      sems: { a: 1, b: 1 },
      vars: {},
      names: ['T1', 'T2'],
      threads: [
        lockProgram('a', 'b', mode),
        id === 'ordered' ? lockProgram('a', 'b', mode) : lockProgram('b', 'a', mode),
      ],
    };
    CACHE.set(id, c);
  }
  return c;
}

export type State = ProgState;
export interface Action {
  thread: number;
}

export function threadStatus(id: ScenarioId, state: State, thread: number) {
  return runnable(scenario(id), state, thread);
}

export function simulate(actions: readonly Action[], id: ScenarioId): Trace<State, SemKey> {
  const scn = scenario(id);
  return buildActionTrace<State, Action, SemKey>(
    { state: initialProgState(scn), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const t = stepProgram(scn, state, a.thread);
      return { state: t.state, narration: t.narration, marks: t.marks };
    },
  );
}

const EXPLORE = new Map<ScenarioId, ProgExploration>();
export function explore(id: ScenarioId): ProgExploration {
  let c = EXPLORE.get(id);
  if (!c) {
    c = exploreProgram(scenario(id));
    EXPLORE.set(id, c);
  }
  return c;
}

export interface Conditions {
  /** A resource is held by one thread at a time (always true for these locks). */
  mutualExclusion: boolean;
  /** Some blocked thread holds a lock while waiting for another. */
  holdAndWait: boolean;
  /** Locks cannot be taken away from their holder (always true for locks). */
  noPreemption: boolean;
  /** The wait-for relation contains a cycle. */
  circularWait: boolean;
  /** waitFor[i] = threads that thread i is waiting for. */
  waitFor: number[][];
}

export function conditions(state: State): Conditions {
  const n = state.threads.length;
  const holds = (th: number) => Object.values(state.holders).some((h) => h.includes(th));
  const waitFor: number[][] = Array.from({ length: n }, () => []);
  state.threads.forEach((t, i) => {
    if (t.blocked !== null) {
      for (const h of state.holders[t.blocked] ?? []) if (h !== i) waitFor[i]!.push(h);
    }
  });
  // cycle detection (depth-first)
  const color = new Array<number>(n).fill(0);
  let cyc = false;
  const visit = (u: number) => {
    color[u] = 1;
    for (const v of waitFor[u]!) {
      if (color[v] === 1) cyc = true;
      else if (color[v] === 0) visit(v);
    }
    color[u] = 2;
  };
  for (let i = 0; i < n; i++) if (color[i] === 0) visit(i);
  return {
    mutualExclusion: Object.values(state.holders).some((h) => h.length > 0),
    holdAndWait: state.threads.some((t, i) => t.blocked !== null && holds(i)),
    noPreemption: true,
    circularWait: cyc,
    waitFor,
  };
}
