import { buildActionTrace } from '@/engine/actionTrace';
import {
  exploreProgram,
  initialProgState,
  runnable,
  stepProgram,
  type ProgOp,
  type ProgScenario,
  type ProgState,
  type ProgExploration,
  type SemKey,
} from '@/engine/semProgram';
import type { Trace } from '@/engine/trace';

/*
 * Readers–writers with three readers (R1–R3) and one writer (W).
 *  - first:   readers-preference (Courtois et al. "first problem"): w + readcount. Readers that
 *             arrive while others are reading go straight in, so a writer can be overtaken
 *             arbitrarily often.
 *  - second:  writers-preference (Courtois et al.): once a writer is waiting, no new reader may
 *             start. Readers can starve instead.
 *  - unsafe:  readers take no lock at all, so a writer can write while they read.
 */

export const SCENARIOS = ['first', 'second', 'unsafe'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

/** The unsafe version has no gate: its writer never waits, so nothing can overtake it. */
export const countsOvertakes = (id: ScenarioId) => id !== 'unsafe';

export const READERS = 3;
export const WRITER = READERS; // thread index of the writer
export const LIMITS = { maxActions: 120 } as const;

const w = (sem: string): ProgOp => ({ kind: 'wait', sem });
const s = (sem: string): ProgOp => ({ kind: 'signal', sem });
const READ: ProgOp = { kind: 'work', label: 'READ', tag: 'read' };
const WRITE: ProgOp = { kind: 'work', label: 'WRITE', tag: 'write' };
const add = (v: string, d: number): ProgOp => ({ kind: 'add', v, d });
const ifw = (v: string, eq: number, sem: string): ProgOp => ({ kind: 'ifWait', v, eq, sem });
const ifs = (v: string, eq: number, sem: string): ProgOp => ({ kind: 'ifSignal', v, eq, sem });

const forbidden = (inside: readonly (string | null)[]) => {
  const writers = inside.filter((t) => t === 'write').length;
  const readers = inside.filter((t) => t === 'read').length;
  return writers > 1 || (writers === 1 && readers > 0);
};

/**
 * Count readers that pass the point that admits them while the writer is already waiting: they
 * overtake it. In the first solution that point is `readcount++`; in the writer-priority one it is
 * `wait(r)`, the gate the writer closes. A reader already past its gate when the writer arrived
 * (e.g. between `wait(r)` and `readcount++`) was ahead of it and does not count.
 */
const passesGate = (id: ScenarioId, op: ProgOp | undefined) =>
  id === 'second'
    ? op?.kind === 'wait' && op.sem === 'r'
    : op?.kind === 'add' && op.v === 'readcount' && op.d > 0;

const trackFor =
  (id: ScenarioId) =>
  (prev: ProgState, next: ProgState, thread: number): Record<string, number> => {
    if (thread >= READERS || prev.threads[WRITER]!.blocked === null) return {};
    const t = prev.threads[thread]!;
    if (t.blocked !== null) return {};
    // the reader's step must actually get it past the gate (a wait that blocks does not)
    const passed = next.threads[thread]!.pc > t.pc && next.threads[thread]!.blocked === null;
    return passed && passesGate(id, reader[id][t.pc]) ? { overtakes: 1 } : {};
  };

const reader: Record<ScenarioId, readonly ProgOp[]> = {
  first: [
    w('mutex'),
    add('readcount', 1),
    ifw('readcount', 1, 'w'),
    s('mutex'),
    READ,
    w('mutex'),
    add('readcount', -1),
    ifs('readcount', 0, 'w'),
    s('mutex'),
  ],
  second: [
    w('mutex3'),
    w('r'),
    w('mutex1'),
    add('readcount', 1),
    ifw('readcount', 1, 'w'),
    s('mutex1'),
    s('r'),
    s('mutex3'),
    READ,
    w('mutex1'),
    add('readcount', -1),
    ifs('readcount', 0, 'w'),
    s('mutex1'),
  ],
  unsafe: [READ],
};

const writer: Record<ScenarioId, readonly ProgOp[]> = {
  first: [w('w'), WRITE, s('w')],
  second: [
    w('mutex2'),
    add('writecount', 1),
    ifw('writecount', 1, 'r'),
    s('mutex2'),
    w('w'),
    WRITE,
    s('w'),
    w('mutex2'),
    add('writecount', -1),
    ifs('writecount', 0, 'r'),
    s('mutex2'),
  ],
  unsafe: [w('w'), WRITE, s('w')],
};

const SEMS: Record<ScenarioId, Record<string, number>> = {
  first: { mutex: 1, w: 1 },
  second: { mutex1: 1, mutex2: 1, w: 1, r: 1, mutex3: 1 },
  unsafe: { w: 1 },
};

export function scenarioOf(id: ScenarioId): ProgScenario {
  return {
    sems: SEMS[id],
    // the unsafe version uses no reader count at all
    vars:
      id === 'second' ? { readcount: 0, writecount: 0 } : id === 'first' ? { readcount: 0 } : {},
    names: ['R1', 'R2', 'R3', 'W'],
    threads: [reader[id], reader[id], reader[id], writer[id]],
    forbidden,
    track: trackFor(id),
  };
}

const CACHE = new Map<ScenarioId, ProgScenario>();
export function scenario(id: ScenarioId): ProgScenario {
  let c = CACHE.get(id);
  if (!c) {
    c = scenarioOf(id);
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

/**
 * Scenarios whose listing spreads an `if` over two lines (test, then body): a skipped `if` lights
 * only the test line (`tN-i-if`), not the body that did not run.
 */
const SPLIT_IF: ReadonlySet<ScenarioId> = new Set(['first']);

export function simulate(actions: readonly Action[], id: ScenarioId): Trace<State, SemKey> {
  const scn = scenario(id);
  return buildActionTrace<State, Action, SemKey>(
    { state: initialProgState(scn), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const t = stepProgram(scn, state, a.thread);
      return {
        state: t.state,
        narration: t.narration,
        marks:
          t.narration.key === 'n.skip' && SPLIT_IF.has(id)
            ? t.marks.map((m) => `${m}-if`)
            : t.marks,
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
