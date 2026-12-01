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
 * A one-slot buffer guarded by a monitor: one producer P (two rounds) and two consumers C1, C2
 * (one item each). The consumers' guard is `count == 0`.
 *  - mesa-while: Mesa signaling, `while` guard → correct.
 *  - mesa-if:    Mesa signaling, `if` guard → a woken consumer may find the slot already taken.
 *  - hoare-if:   Hoare signaling hands the monitor to the woken consumer → `if` is enough.
 */

export const SCENARIOS = ['mesa-while', 'mesa-if', 'hoare-if'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const LIMITS = { maxActions: 120 } as const;

const cond = (v: string, cmp: 'eq' | 'ne', to: number) => ({ v, cmp, to }) as const;

function producer(guard: 'while' | 'if'): MonOp[] {
  return [
    { kind: 'lock', m: 'm' },
    { kind: 'wait', cv: 'notFull', m: 'm', cond: cond('count', 'eq', 1), guard },
    { kind: 'add', v: 'count', d: 1 },
    { kind: 'signal', cv: 'notEmpty' },
    { kind: 'unlock', m: 'm' },
  ];
}
function consumer(guard: 'while' | 'if'): MonOp[] {
  return [
    { kind: 'lock', m: 'm' },
    { kind: 'wait', cv: 'notEmpty', m: 'm', cond: cond('count', 'eq', 0), guard },
    { kind: 'add', v: 'count', d: -1 },
    { kind: 'signal', cv: 'notFull' },
    { kind: 'unlock', m: 'm' },
  ];
}

const CACHE = new Map<ScenarioId, MonScenario>();
export function scenario(id: ScenarioId): MonScenario {
  let c = CACHE.get(id);
  if (!c) {
    const guard = id === 'mesa-while' ? 'while' : 'if';
    const prod = producer(guard);
    // P runs two rounds; the consumers one each, so their programs are shorter in effect
    c = {
      semantics: id === 'hoare-if' ? 'hoare' : 'mesa',
      mutexes: ['m'],
      cvs: ['notEmpty', 'notFull'],
      vars: { count: 0 },
      names: ['P', 'C1', 'C2'],
      threads: [[...prod, ...prod], consumer(guard), consumer(guard)],
      // the slot holds 0 or 1 item
      bad: (st) => (st.vars.count ?? 0) < 0 || (st.vars.count ?? 0) > 1,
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

const EXPLORE = new Map<ScenarioId, MonExploration>();
export function explore(id: ScenarioId): MonExploration {
  let c = EXPLORE.get(id);
  if (!c) {
    c = exploreMonitor(scenario(id));
    EXPLORE.set(id, c);
  }
  return c;
}
