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
 * Five philosophers, five chopsticks (semaphores c0…c4). Philosopher i has chopstick c[i] on the
 * left and c[(i+1) % 5] on the right and eats once.
 *  - naive:      everybody takes left, then right  → deadlock if all take the left one at once.
 *  - asymmetric: even philosophers left-first, odd philosophers right-first.
 *  - ordered:    always take the lower-numbered chopstick first (resource ordering).
 *  - room:       at most four philosophers may sit down (semaphore room = 4).
 */

export const SCENARIOS = ['naive', 'asymmetric', 'ordered', 'room'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const N = 5;
export const LIMITS = { maxActions: 100 } as const;

const w = (sem: string): ProgOp => ({ kind: 'wait', sem });
const s = (sem: string): ProgOp => ({ kind: 'signal', sem });
const EAT: ProgOp = { kind: 'work', label: 'eat()', tag: 'eat' };

function program(id: ScenarioId, i: number): ProgOp[] {
  const left = `c${i}`;
  const right = `c${(i + 1) % N}`;
  switch (id) {
    case 'naive':
      return [w(left), w(right), EAT, s(right), s(left)];
    case 'asymmetric':
      return i % 2 === 0
        ? [w(left), w(right), EAT, s(right), s(left)]
        : [w(right), w(left), EAT, s(left), s(right)];
    case 'ordered': {
      const [a, b] = i < (i + 1) % N ? [left, right] : [right, left];
      return [w(a), w(b), EAT, s(b), s(a)];
    }
    case 'room':
      return [w('room'), w(left), w(right), EAT, s(right), s(left), s('room')];
  }
}

/** Two neighbors eating together would mean they share a chopstick. */
const forbidden = (inside: readonly (string | null)[]) =>
  inside.some((t, i) => t === 'eat' && inside[(i + 1) % N] === 'eat');

const CACHE = new Map<ScenarioId, ProgScenario>();
export function scenario(id: ScenarioId): ProgScenario {
  let c = CACHE.get(id);
  if (!c) {
    const sems: Record<string, number> = Object.fromEntries(
      Array.from({ length: N }, (_, i) => [`c${i}`, 1]),
    );
    if (id === 'room') sems.room = N - 1;
    c = {
      sems,
      vars: {},
      names: Array.from({ length: N }, (_, i) => `P${i}`),
      threads: Array.from({ length: N }, (_, i) => program(id, i)),
      forbidden,
    };
    CACHE.set(id, c);
  }
  return c;
}

export type State = ProgState;
export interface Action {
  thread: number;
}

/**
 * Which philosopher currently holds each chopstick (null = on the table). A philosopher holds
 * chopstick k from the moment its wait(c_k) has completed until its signal(c_k) has run.
 */
export function holders(id: ScenarioId, state: State): (number | null)[] {
  const scn = scenario(id);
  const held: (number | null)[] = Array.from({ length: N }, () => null);
  scn.threads.forEach((ops, th) => {
    const pc = state.threads[th]!.pc;
    for (let k = 0; k < N; k++) {
      const waitIdx = ops.findIndex((op) => op.kind === 'wait' && op.sem === `c${k}`);
      const signalIdx = ops.findIndex((op) => op.kind === 'signal' && op.sem === `c${k}`);
      if (waitIdx >= 0 && waitIdx < pc && !(signalIdx >= 0 && signalIdx < pc)) held[k] = th;
    }
  });
  return held;
}

export type PhilState =
  'thinking' | 'hungry' | 'one' | 'two' | 'waiting' | 'eating' | 'leaving' | 'done';

export function philState(id: ScenarioId, state: State, th: number): PhilState {
  const t = state.threads[th]!;
  const ops = scenario(id).threads[th]!;
  if (t.pc >= ops.length) return 'done';
  if (state.inside[th] === 'eat') return 'eating';
  if (t.blocked !== null) return 'waiting';
  if (t.pc === 0) return 'thinking';
  // label by what the philosopher really holds, not by how far its program has got
  const held = holders(id, state).filter((h) => h === th).length;
  // after eat() with both chopsticks down, only the exit steps (e.g. signal(room)) remain
  const eatIdx = ops.findIndex((op) => op.kind === 'work');
  if (held === 0 && eatIdx >= 0 && t.pc > eatIdx) return 'leaving';
  return held === 0 ? 'hungry' : held === 1 ? 'one' : 'two';
}

export function threadStatus(id: ScenarioId, state: State, th: number) {
  return runnable(scenario(id), state, th);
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
