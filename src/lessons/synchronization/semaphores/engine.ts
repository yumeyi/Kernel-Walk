import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Counting semaphores with two implementations of wait():
 *  - blocking (textbook): wait does value--, and a negative value means the caller joins the
 *    semaphore's FIFO queue and sleeps; signal does value++ and wakes the head of the queue if the
 *    value is still ≤ 0. The woken thread's wait() is then complete. |value| is the queue length.
 *  - spin: wait spins until value > 0 and then decrements (the test-and-decrement is atomic).
 * POSIX sem_t keeps its value ≥ 0 and does not expose this bookkeeping; the textbook form is used
 * because it makes the queue visible.
 */

export const SCENARIOS = ['mutex', 'pool', 'order', 'deadlock'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export const IMPLS = ['blocking', 'spin'] as const;
export type Impl = (typeof IMPLS)[number];

export type Op =
  { kind: 'wait' | 'signal'; sem: string } | { kind: 'work'; label: string; cs?: boolean };

export interface Scenario {
  id: ScenarioId;
  sems: Record<string, number>;
  threads: Op[][];
  /** At most this many threads may be at a `cs` op at once. */
  maxInCs?: number;
}

const w = (sem: string): Op => ({ kind: 'wait', sem });
const s = (sem: string): Op => ({ kind: 'signal', sem });

export const SCENARIO_DEFS: Record<ScenarioId, Scenario> = {
  mutex: {
    id: 'mutex',
    sems: { mutex: 1 },
    threads: [
      [w('mutex'), { kind: 'work', label: 'CS', cs: true }, s('mutex')],
      [w('mutex'), { kind: 'work', label: 'CS', cs: true }, s('mutex')],
    ],
    maxInCs: 1,
  },
  pool: {
    id: 'pool',
    sems: { pool: 2 },
    threads: [0, 1, 2].map(() => [
      w('pool'),
      { kind: 'work', label: 'use', cs: true } as Op,
      s('pool'),
    ]),
    maxInCs: 2,
  },
  order: {
    id: 'order',
    sems: { sync: 0 },
    threads: [
      [{ kind: 'work', label: 'A' }, s('sync')],
      [w('sync'), { kind: 'work', label: 'B' }],
    ],
  },
  deadlock: {
    id: 'deadlock',
    sems: { a: 1, b: 1 },
    threads: [
      [w('a'), w('b'), { kind: 'work', label: 'use_both', cs: true }, s('b'), s('a')],
      [w('b'), w('a'), { kind: 'work', label: 'use_both', cs: true }, s('a'), s('b')],
    ],
  },
};

export const LIMITS = { maxActions: 60 } as const;

export interface ThreadState {
  pc: number;
  /** Name of the semaphore the thread sleeps on (blocking implementation). */
  blocked: string | null;
  /**
   * Busy-waiting implementation: the thread has already spun at least once on its current wait().
   * A spinning deadlock is declared only then, like the blocking one only once everyone sleeps.
   */
  spun?: boolean;
}

export interface State {
  scenario: ScenarioId;
  impl: Impl;
  sems: Readonly<Record<string, number>>;
  queues: Readonly<Record<string, readonly number[]>>;
  threads: readonly ThreadState[];
  /** Busy-wait iterations wasted so far. */
  spins: number;
  /** Labels of the work operations in the order they ran. */
  done: readonly string[];
  last: number | null;
  /** Threads currently inside a critical section. */
  inCs: number;
  /** An invariant was broken (too many in the critical section, or B ran before A). */
  violated: boolean;
  /** Every unfinished thread is stuck waiting. */
  deadlock: boolean;
}

export interface Action {
  thread: number;
}

export function program(scenario: ScenarioId, thread: number): readonly Op[] {
  return SCENARIO_DEFS[scenario].threads[thread] ?? [];
}

export function threadCount(scenario: ScenarioId): number {
  return SCENARIO_DEFS[scenario].threads.length;
}

function countInCs(scenario: ScenarioId, threads: readonly ThreadState[]): number {
  return threads.filter((t, i) => {
    const op = program(scenario, i)[t.pc];
    return op?.kind === 'work' && op.cs === true && t.blocked === null;
  }).length;
}

function isDeadlocked(
  scenario: ScenarioId,
  impl: Impl,
  sems: Record<string, number>,
  threads: readonly ThreadState[],
): boolean {
  let unfinished = 0;
  for (let i = 0; i < threads.length; i++) {
    const t = threads[i]!;
    const op = program(scenario, i)[t.pc];
    if (!op) continue;
    unfinished++;
    const stuck =
      t.blocked !== null ||
      (impl === 'spin' && op.kind === 'wait' && (sems[op.sem] ?? 0) <= 0 && t.spun === true);
    if (!stuck) return false;
  }
  return unfinished > 0;
}

export function initialState(scenario: ScenarioId, impl: Impl): State {
  const def = SCENARIO_DEFS[scenario];
  const threads = def.threads.map(() => ({ pc: 0, blocked: null }));
  return {
    scenario,
    impl,
    sems: { ...def.sems },
    queues: Object.fromEntries(Object.keys(def.sems).map((k) => [k, [] as number[]])),
    threads,
    spins: 0,
    done: [],
    last: null,
    inCs: 0,
    violated: false,
    deadlock: false,
  };
}

export type Runnable = 'ok' | 'done' | 'blocked';

export function runnable(state: State, thread: number): Runnable {
  const t = state.threads[thread];
  if (!t) return 'done';
  if (program(state.scenario, thread)[t.pc] === undefined) return 'done';
  return t.blocked !== null ? 'blocked' : 'ok';
}

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks?: readonly string[];
  changed: boolean;
}

export function stepThread(state: State, thread: number): Transition {
  const n = thread + 1;
  const status = runnable(state, thread);
  if (status === 'done') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.done', params: { n } },
      changed: false,
    };
  }
  const me = state.threads[thread]!;
  const op = program(state.scenario, thread)[me.pc]!;
  const mark = `t${n}-${me.pc}`;
  if (status === 'blocked') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.blocked', params: { n, sem: me.blocked! } },
      marks: [mark],
      changed: false,
    };
  }
  const sems = { ...state.sems };
  const queues = { ...state.queues };
  const threads = [...state.threads];
  let spins = state.spins;
  let done = state.done;
  let narration: Transition['narration'];
  const marks: string[] = [mark];
  let changed = true;
  const advance = (i: number) => {
    threads[i] = { pc: threads[i]!.pc + 1, blocked: null };
  };
  switch (op.kind) {
    case 'wait': {
      if (state.impl === 'spin') {
        if (sems[op.sem]! > 0) {
          sems[op.sem] = sems[op.sem]! - 1;
          advance(thread);
          narration = { key: 'n.waitPass', params: { n, sem: op.sem, v: sems[op.sem]! } };
          marks.push('sem-wait');
        } else {
          spins++;
          changed = false;
          threads[thread] = { ...me, spun: true };
          narration = { key: 'n.spin', params: { n, sem: op.sem } };
          marks.push('sem-spin');
        }
      } else {
        sems[op.sem] = sems[op.sem]! - 1;
        marks.push('sem-wait');
        if (sems[op.sem]! < 0) {
          queues[op.sem] = [...(queues[op.sem] ?? []), thread];
          threads[thread] = { pc: me.pc, blocked: op.sem };
          narration = { key: 'n.waitBlock', params: { n, sem: op.sem, v: sems[op.sem]! } };
          marks.push('sem-block');
        } else {
          advance(thread);
          narration = { key: 'n.waitPass', params: { n, sem: op.sem, v: sems[op.sem]! } };
        }
      }
      break;
    }
    case 'signal': {
      sems[op.sem] = sems[op.sem]! + 1;
      advance(thread);
      marks.push('sem-signal');
      if (state.impl === 'blocking' && sems[op.sem]! <= 0) {
        const q = queues[op.sem]!;
        const woken = q[0]!;
        queues[op.sem] = q.slice(1);
        advance(woken); // its wait() is now complete
        narration = {
          key: 'n.signalWake',
          params: { n, sem: op.sem, v: sems[op.sem]!, m: woken + 1 },
        };
        marks.push('sem-wakeup');
      } else {
        // In the spinning version nobody sleeps, but a waiter may still be spinning.
        const key = state.impl === 'spin' ? 'n.signalSpin' : 'n.signal';
        narration = { key, params: { n, sem: op.sem, v: sems[op.sem]! } };
      }
      break;
    }
    case 'work': {
      done = [...done, op.label];
      advance(thread);
      narration = { key: op.cs ? 'n.leaveCs' : 'n.work', params: { n, label: op.label } };
      break;
    }
  }
  const def = SCENARIO_DEFS[state.scenario];
  const inCs = countInCs(state.scenario, threads);
  let violated = state.violated;
  if (def.maxInCs !== undefined && inCs > def.maxInCs) violated = true;
  if (op.kind === 'work' && op.label === 'B' && !state.done.includes('A')) violated = true;
  if (violated && !state.violated) {
    narration = { key: 'n.violation', params: { n } };
  }
  const next: State = {
    ...state,
    sems,
    queues,
    threads,
    spins,
    done,
    last: thread,
    inCs,
    violated,
    deadlock: isDeadlocked(state.scenario, state.impl, sems, threads),
  };
  return { state: next, narration, marks, changed };
}

export function simulate(
  actions: readonly Action[],
  scenario: ScenarioId,
  impl: Impl,
): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(scenario, impl), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => stepThread(state, action.thread),
  );
}

export interface Exploration {
  states: number;
  /** A deadlock is reachable. */
  deadlock: boolean;
  /** An invariant violation is reachable. */
  violation: boolean;
  /** Largest number of threads ever inside the critical section at once. */
  maxInCs: number;
  /** All threads can finish in some schedule. */
  completes: boolean;
  /** Counterexample schedule for the deadlock (thread ids), if any. */
  deadlockPath: number[] | null;
  violationPath: number[] | null;
}

/** Breadth-first search over every interleaving of the scenario. */
export function explore(scenario: ScenarioId, impl: Impl): Exploration {
  const key = (st: State) => JSON.stringify([st.threads, st.sems, st.queues, st.done, st.violated]);
  const start = initialState(scenario, impl);
  const parent = new Map<string, { from: string | null; via: number | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: State[] = [start];
  const out: Exploration = {
    states: 0,
    deadlock: false,
    violation: false,
    maxInCs: 0,
    completes: false,
    deadlockPath: null,
    violationPath: null,
  };
  const pathTo = (k: string): number[] => {
    const path: number[] = [];
    for (let cur: string | null = k; cur;) {
      const e: { from: string | null; via: number | null } = parent.get(cur)!;
      if (e.via !== null) path.push(e.via);
      cur = e.from;
    }
    return path.reverse();
  };
  const n = threadCount(scenario);
  for (let head = 0; head < queue.length; head++) {
    const st = queue[head]!;
    const k = key(st);
    out.maxInCs = Math.max(out.maxInCs, st.inCs);
    if (st.deadlock && !out.deadlock) {
      out.deadlock = true;
      out.deadlockPath = pathTo(k);
    }
    if (st.violated && !out.violation) {
      out.violation = true;
      out.violationPath = pathTo(k);
    }
    if (st.threads.every((t, i) => program(scenario, i)[t.pc] === undefined)) out.completes = true;
    for (let i = 0; i < n; i++) {
      if (runnable(st, i) !== 'ok') continue;
      const t = stepThread(st, i);
      // a first spin is followed: it is what makes a spinning deadlock visible
      if (!t.changed && st.threads[i]!.spun) continue;
      const nk = key(t.state);
      if (parent.has(nk)) continue;
      parent.set(nk, { from: k, via: i });
      queue.push(t.state);
    }
  }
  out.states = queue.length;
  return out;
}

/** Source text of an operation as shown on the stage (code, not translated). */
export function opText(op: Op): string {
  switch (op.kind) {
    case 'wait':
      return `wait(&${op.sem});`;
    case 'signal':
      return `signal(&${op.sem});`;
    case 'work':
      switch (op.label) {
        case 'CS':
          return '/* critical section */';
        case 'use':
          return '/* use the resource */';
        case 'use_both':
          return '/* use a and b */';
        default:
          return `${op.label}();`;
      }
  }
}
