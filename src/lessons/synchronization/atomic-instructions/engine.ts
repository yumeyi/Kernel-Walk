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
import type { Narration, Trace } from '@/engine/trace';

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

/** tas and swap declare `bool lock`: the stage and the narration write false/true there, as the code does. */
export const BOOL_LOCK: ReadonlySet<ScenarioId> = new Set(['tas', 'swap']);

/** How the shared variable `name` reads on screen in scenario `id` (one formula for stage and narration). */
export function varText(id: ScenarioId, name: string, v: number): string {
  return BOOL_LOCK.has(id) && name === 'lock' ? String(v !== 0) : String(v);
}

export type Key =
  SemKey | 'n.storeEnterCs' | 'n.storeViolation' | 'n.lockAcquireBool' | 'n.lockSpinBool';

/*
 * The shared program engine narrates every store as a plain assignment and the lock instructions in
 * 0/1. Here a store that takes the thread into the critical section (the broken lock's `lock = 1`)
 * says so, and so does the one that breaks mutual exclusion (L-U09-03); a bool lock reads
 * false/true (L-U09-04). Decided on the states, not on the step number.
 */
function narrate(
  id: ScenarioId,
  prev: State,
  next: State,
  thread: number,
  n: Narration<SemKey>,
): Narration<Key> {
  const p = n.params ?? {};
  if (n.key === 'n.store') {
    const v = varText(id, String(p.var), Number(p.v));
    const entered = next.inside[thread] === 'cs' && prev.inside[thread] !== 'cs';
    if (next.violated && !prev.violated && entered) {
      const others = scenario(id).names.filter((_, i) => i !== thread && next.inside[i] === 'cs');
      return { key: 'n.storeViolation', params: { ...p, v, other: others } };
    }
    if (entered) return { key: 'n.storeEnterCs', params: { ...p, v } };
    return { key: 'n.store', params: { ...p, v } };
  }
  if (BOOL_LOCK.has(id) && n.key === 'n.lockAcquire') return { ...n, key: 'n.lockAcquireBool' };
  if (BOOL_LOCK.has(id) && n.key === 'n.lockSpin') return { ...n, key: 'n.lockSpinBool' };
  return n;
}

export function simulate(actions: readonly Action[], id: ScenarioId): Trace<State, Key> {
  const scn = scenario(id);
  return buildActionTrace<State, Action, Key>(
    { state: initialProgState(scn), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const t = stepProgram(scn, state, a.thread);
      return {
        state: t.state,
        narration: narrate(id, state, t.state, a.thread, t.narration),
        marks: t.marks,
      };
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
