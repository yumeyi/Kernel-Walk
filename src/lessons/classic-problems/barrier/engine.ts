import { buildActionTrace } from '@/engine/actionTrace';
import {
  exploreMonitor,
  initialMonState,
  runnable,
  stepMonitor,
  type MonExploration,
  type MonKey,
  type MonOp,
  type MonScenario,
  type MonState,
} from '@/engine/monitorProgram';
import type { Trace } from '@/engine/trace';

/*
 * A barrier for N = 3 threads that run two rounds: compute, then wait at the barrier until all
 * have arrived. Built from a mutex and a condition variable (Mesa semantics).
 *  - correct: a generation counter makes the barrier reusable: the last arrival resets `count`,
 *             bumps `gen` and broadcasts; the others wait while `gen` still equals the value they
 *             saw on arrival.
 *  - broken:  the naive version waits `while (count < N)` and never resets `count`, so in round 2
 *             nobody waits and a fast thread can lap the others.
 * The invariant: no thread is ever two rounds ahead of another.
 */

export const SCENARIOS = ['correct', 'broken'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const N = 3;
export const ROUNDS = 2;
export const LIMITS = { maxActions: 160 } as const;

const compute: MonOp = { kind: 'work', label: 'compute();', tag: 'compute' };
const lock: MonOp = { kind: 'lock', m: 'm' };
const unlock: MonOp = { kind: 'unlock', m: 'm' };

const PROGRAMS: Record<ScenarioId, readonly MonOp[]> = {
  correct: [
    compute,
    lock,
    { kind: 'copy', v: 'gen', local: 'my' },
    { kind: 'add', v: 'count', d: 1 },
    { kind: 'jump', to: 7, cond: { v: 'count', cmp: 'eq', to: N } },
    {
      kind: 'wait',
      cv: 'cv',
      m: 'm',
      cond: { v: 'gen', cmp: 'eq', to: { local: 'my' } },
      guard: 'while',
    },
    { kind: 'jump', to: 10 },
    { kind: 'set', v: 'count', value: 0 },
    { kind: 'add', v: 'gen', d: 1 },
    { kind: 'broadcast', cv: 'cv' },
    unlock,
  ],
  broken: [
    compute,
    lock,
    { kind: 'add', v: 'count', d: 1 },
    { kind: 'jump', to: 6, cond: { v: 'count', cmp: 'eq', to: N } },
    { kind: 'wait', cv: 'cv', m: 'm', cond: { v: 'count', cmp: 'lt', to: N }, guard: 'while' },
    { kind: 'jump', to: 7 },
    { kind: 'broadcast', cv: 'cv' },
    unlock,
  ],
};

/** Rounds completed by each thread (a finished thread has completed all of them). */
export function roundsDone(state: MonState): number[] {
  return state.threads.map((t) => t.iter);
}

const CACHE = new Map<ScenarioId, MonScenario>();
export function scenario(id: ScenarioId): MonScenario {
  let c = CACHE.get(id);
  if (!c) {
    c = {
      semantics: 'mesa',
      mutexes: ['m'],
      cvs: ['cv'],
      vars: id === 'correct' ? { count: 0, gen: 0 } : { count: 0 },
      names: ['T1', 'T2', 'T3'],
      threads: Array.from({ length: N }, () => PROGRAMS[id]),
      rounds: ROUNDS,
      bad: (st) => {
        const r = roundsDone(st);
        return Math.max(...r) - Math.min(...r) >= 2;
      },
    };
    CACHE.set(id, c);
  }
  return c;
}

export type State = MonState;
export interface Action {
  thread: number;
}

export function threadStatus(id: ScenarioId, state: State, thread: number) {
  return runnable(scenario(id), state, thread);
}

export function simulate(actions: readonly Action[], id: ScenarioId): Trace<State, MonKey> {
  const scn = scenario(id);
  return buildActionTrace<State, Action, MonKey>(
    { state: initialMonState(scn), narration: { key: 'n.init', params: {} }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const t = stepMonitor(scn, state, a.thread);
      return { state: t.state, narration: t.narration, marks: t.marks };
    },
  );
}

/**
 * Lines (0-based op indices) that `thread` has executed in its current round, up to step `index` of
 * `trace`: when its pc moves, the old pc ran; a new round starts over. A jump over lines leaves them
 * out, so the card strikes through only what ran (M-U11-05). Kept out of `MonState` on purpose: a
 * path history there would multiply the states `exploreMonitor` counts.
 */
export function ranThisRound(
  trace: readonly { state: State }[],
  index: number,
  thread: number,
): Set<number> {
  const ran = new Set<number>();
  for (let j = 1; j <= Math.min(index, trace.length - 1); j++) {
    const prev = trace[j - 1]!.state.threads[thread]!;
    const cur = trace[j]!.state.threads[thread]!;
    if (cur.iter !== prev.iter) ran.clear();
    else if (cur.pc !== prev.pc) ran.add(prev.pc);
  }
  return ran;
}

const EXPLORE = new Map<ScenarioId, MonExploration>();
export function explore(id: ScenarioId): MonExploration {
  let c = EXPLORE.get(id);
  if (!c) {
    c = exploreMonitor(scenario(id));
    EXPLORE.set(id, c);
  }
  return c;
}
