import { buildActionTrace } from '@/engine/actionTrace';
import {
  exploreProgram,
  initialProgState,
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
 * Three threads, each entering a critical section twice, protected by a lock built from an atomic
 * hardware instruction. Scenarios:
 *  - broken: `while (lock) ; lock = 1;` — test and set are separate steps, so two threads can pass.
 *  - tas / swap / cas: the lock is acquired by one atomic step (test-and-set, swap, compare-and-swap).
 *  - ticket: fetch-and-add hands out tickets; threads enter in ticket order (fair).
 * `overtakes` counts how many times another thread enters while T1 is busy-waiting, per wait
 * (it starts over when T1 gets in); the explorer reports the largest value any wait reaches.
 */

export const SCENARIOS = ['broken', 'tas', 'swap', 'cas', 'ticket'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const THREADS = 3;
export const ROUNDS = 2;
export const LIMITS = { maxActions: 120 } as const;

// listing text as in code.ts, so the thread cards read like the code panel
const CS: ProgOp = {
  kind: 'work',
  label: 'critical section',
  tag: 'cs',
  text: '/* critical section */',
};
const release: ProgOp = { kind: 'store', v: 'lock', value: 0 };
// tas and swap use a bool lock: the listing says false where the int versions say 0
const releaseBool: ProgOp = { kind: 'store', v: 'lock', value: 0, text: 'lock = false;' };

const program: Record<ScenarioId, readonly ProgOp[]> = {
  broken: [
    { kind: 'spinWhile', v: 'lock', eq: 1 },
    { kind: 'store', v: 'lock', value: 1 },
    CS,
    release,
  ],
  tas: [{ kind: 'lock', v: 'lock', style: 'tas' }, CS, releaseBool],
  swap: [{ kind: 'lock', v: 'lock', style: 'swap' }, CS, releaseBool],
  cas: [{ kind: 'lock', v: 'lock', style: 'cas' }, CS, release],
  ticket: [
    { kind: 'ticket', v: 'next', local: 'my', text: 'int my = fetch_and_add(&next, 1);' },
    { kind: 'spinTurn', v: 'serving', local: 'my' },
    CS,
    { kind: 'add', v: 'serving', d: 1, text: 'serving++;' },
  ],
};

const forbidden = (inside: readonly (string | null)[]) =>
  inside.filter((t) => t === 'cs').length > 1;

const track = (prev: ProgState, next: ProgState): Record<string, number> => {
  if (!next.threads[0]!.spinning) return {};
  let n = 0;
  for (let i = 1; i < THREADS; i++) if (next.inside[i] === 'cs' && prev.inside[i] !== 'cs') n++;
  return n ? { overtakes: n } : {};
};

const CACHE = new Map<ScenarioId, ProgScenario>();
export function scenario(id: ScenarioId): ProgScenario {
  let c = CACHE.get(id);
  if (!c) {
    c = {
      sems: {},
      vars: id === 'ticket' ? { next: 0, serving: 0 } : { lock: 0 },
      names: ['T1', 'T2', 'T3'],
      threads: Array.from({ length: THREADS }, () => program[id]),
      rounds: ROUNDS,
      forbidden,
      track,
      // The count is per wait: it starts over when T1 gets in.
      resetCounters: (prev, next) =>
        next.inside[0] === 'cs' && prev.inside[0] !== 'cs' ? ['overtakes'] : [],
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
