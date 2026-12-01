import { createSems, semSignal, semWait, type SemSet } from './semaphore';

/**
 * A tiny interpreter for threads that coordinate with blocking counting semaphores and a few
 * shared integer variables (read counts and the like). It powers the classic-problem simulators
 * (readers–writers, dining philosophers, …): a scenario lists the threads' programs, a step runs
 * one operation of one thread, and `exploreProgram` visits every interleaving.
 *
 * Narration keys are a fixed set (SemKey) that every lesson's string table must define, so lessons
 * can type their traces with their own StringKey.
 */

export type SemKey =
  | 'n.init'
  | 'n.waitPass'
  | 'n.waitBlock'
  | 'n.signal'
  | 'n.signalWake'
  | 'n.add'
  | 'n.skip'
  | 'n.work'
  | 'n.blocked'
  | 'n.done'
  | 'n.tryFail'
  | 'n.goto'
  | 'n.lockAcquire'
  | 'n.lockSpin'
  | 'n.store'
  | 'n.ticket'
  | 'n.turnPass'
  | 'n.spinTurn'
  | 'n.spinWhile';

export type ProgOp =
  | { kind: 'wait' | 'signal'; sem: string }
  /** shared variable += d */
  | {
      kind: 'add';
      v: string;
      d: number;
      /** How the listing shows it, e.g. `serving++;` */ text?: string;
    }
  /** wait(sem) only if the shared variable equals `eq`; otherwise skip */
  | { kind: 'ifWait' | 'ifSignal'; v: string; eq: number; sem: string }
  /** Jump to operation `to` (an index; `to` ≥ program length ends the thread). */
  | { kind: 'goto'; to: number; /** How the listing shows it, e.g. `goto retry;` */ text?: string }
  /** Non-blocking wait: take the semaphore if its value is positive, otherwise jump to `fail`. */
  | { kind: 'tryWait'; sem: string; fail: number; /** How the listing shows it */ text?: string }
  /** a piece of work; `tag` classifies it (e.g. 'read', 'write', 'eat') for invariants */
  | {
      kind: 'work';
      label: string;
      tag: string;
      /** How the listing shows it, e.g. `/* critical section *\/` (default: the label) */
      text?: string;
    }
  /**
   * Atomic acquire loop on a flag variable: `while (test_and_set(&v));` (style 'tas'),
   * `while (compare_and_swap(&v, 0, 1) != 0);` ('cas') or `key = 1; do swap(&v, &key); while (key);`
   * ('swap'). One step either acquires (v 0 → 1) or spins (nothing changes).
   */
  | { kind: 'lock'; v: string; style: 'tas' | 'cas' | 'swap' }
  /** v = value */
  | { kind: 'store'; v: string; value: number; /** How the listing shows it */ text?: string }
  /** local = fetch_and_add(&v, 1): take a ticket */
  | { kind: 'ticket'; v: string; local: string; /** How the listing shows it */ text?: string }
  /** while (v != local) ;  — spin until the shared variable equals the thread's local */
  | { kind: 'spinTurn'; v: string; local: string }
  /** while (v == eq) ;  — a plain (non-atomic) busy-wait test */
  | { kind: 'spinWhile'; v: string; eq: number };

export interface ProgScenario {
  sems: Record<string, number>;
  vars: Record<string, number>;
  /** Display names of the threads, used in narration. */
  names: readonly string[];
  threads: readonly (readonly ProgOp[])[];
  /** How many times every thread runs its program (default 1). */
  rounds?: number;
  /** Returns true when the combination of what threads are doing right now is forbidden. */
  forbidden?: (inside: readonly (string | null)[]) => boolean;
  /** Extra per-step counters (e.g. how often readers overtake a waiting writer). */
  track?: (prev: ProgState, next: ProgState, thread: number) => Record<string, number>;
  /** Names of counters to reset to 0 after this step (e.g. when the waiting thread gets in). */
  resetCounters?: (prev: ProgState, next: ProgState, thread: number) => readonly string[];
}

export interface ThreadSt {
  pc: number;
  blocked: string | null;
  /** Completed rounds (when the scenario repeats the program). */
  iter: number;
  /** Per-thread local variables (tickets). */
  locals: Readonly<Record<string, number>>;
  /** The last attempt to enter failed (the thread is busy-waiting). */
  spinning: boolean;
}

export interface ProgState {
  sems: SemSet;
  vars: Readonly<Record<string, number>>;
  threads: readonly ThreadSt[];
  /** Tag of the work operation each thread has arrived at (null when not inside work). */
  inside: readonly (string | null)[];
  last: number | null;
  deadlock: boolean;
  violated: boolean;
  counters: Readonly<Record<string, number>>;
  /** Work labels executed so far, in order. */
  log: readonly string[];
  /** Threads currently holding a unit of each semaphore (a successful wait until its signal). */
  holders: Readonly<Record<string, readonly number[]>>;
}

const LOCK_FN = { tas: 'test_and_set', cas: 'compare_and_swap', swap: 'swap' } as const;

export type Runnable = 'ok' | 'done' | 'blocked';

export function opAt(scn: ProgScenario, state: ProgState, thread: number): ProgOp | undefined {
  return scn.threads[thread]?.[state.threads[thread]?.pc ?? -1];
}

export function runnable(scn: ProgScenario, state: ProgState, thread: number): Runnable {
  if (opAt(scn, state, thread) === undefined) return 'done';
  return state.threads[thread]!.blocked !== null ? 'blocked' : 'ok';
}

function computeInside(scn: ProgScenario, threads: readonly ThreadSt[]): (string | null)[] {
  return threads.map((t, i) => {
    const op = scn.threads[i]?.[t.pc];
    return op?.kind === 'work' && t.blocked === null ? op.tag : null;
  });
}

/** Would this thread's next step only spin (change nothing)? */
function wouldSpin(op: ProgOp, t: ThreadSt, vars: Readonly<Record<string, number>>): boolean {
  switch (op.kind) {
    case 'lock':
      return (vars[op.v] ?? 0) !== 0;
    case 'spinTurn':
      return (vars[op.v] ?? 0) !== (t.locals[op.local] ?? 0);
    case 'spinWhile':
      return (vars[op.v] ?? 0) === op.eq;
    default:
      return false;
  }
}

function isDeadlocked(
  scn: ProgScenario,
  threads: readonly ThreadSt[],
  vars: Readonly<Record<string, number>>,
): boolean {
  let unfinished = 0;
  for (let i = 0; i < threads.length; i++) {
    const op = scn.threads[i]![threads[i]!.pc];
    if (op === undefined) continue;
    unfinished++;
    if (threads[i]!.blocked === null && !wouldSpin(op, threads[i]!, vars)) return false;
  }
  return unfinished > 0;
}

export function initialProgState(scn: ProgScenario): ProgState {
  const threads: ThreadSt[] = scn.threads.map(() => ({
    pc: 0,
    blocked: null,
    iter: 0,
    locals: {},
    spinning: false,
  }));
  const inside = computeInside(scn, threads);
  return {
    sems: createSems(scn.sems),
    vars: { ...scn.vars },
    threads,
    inside,
    last: null,
    deadlock: false,
    violated: scn.forbidden?.(inside) ?? false,
    counters: {},
    log: [],
    holders: Object.fromEntries(Object.keys(scn.sems).map((k) => [k, [] as number[]])),
  };
}

export interface ProgTransition {
  state: ProgState;
  narration: { key: SemKey; params: Record<string, string | number> };
  /** Names of marks: `t<thread+1>-<pc>` plus nothing else; lessons add their own if needed. */
  marks: string[];
  changed: boolean;
}

export function stepProgram(scn: ProgScenario, state: ProgState, thread: number): ProgTransition {
  const who = scn.names[thread] ?? `T${thread + 1}`;
  const status = runnable(scn, state, thread);
  if (status === 'done') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.done', params: { who } },
      marks: [],
      changed: false,
    };
  }
  const me = state.threads[thread]!;
  const op = opAt(scn, state, thread)!;
  const marks = [`t${thread + 1}-${me.pc}`];
  if (status === 'blocked') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.blocked', params: { who, sem: me.blocked! } },
      marks,
      changed: false,
    };
  }
  let sems = state.sems;
  let vars = state.vars;
  let log = state.log;
  let holders = state.holders;
  const threads = [...state.threads];
  const rounds = scn.rounds ?? 1;
  const advance = (i: number) => {
    const t = threads[i]!;
    const len = scn.threads[i]!.length;
    const end = t.pc + 1 >= len;
    // After the last round the thread stops with pc = len ("done"); otherwise it starts over.
    threads[i] = {
      ...t,
      pc: end && t.iter + 1 >= rounds ? len : end ? 0 : t.pc + 1,
      iter: end ? t.iter + 1 : t.iter,
      blocked: null,
      spinning: false,
    };
  };
  const spin = () => {
    threads[thread] = { ...me, spinning: true };
  };
  let narration: ProgTransition['narration'];

  const doWait = (sem: string) => {
    const r = semWait(sems, sem, thread);
    sems = r.set;
    if (r.blocked) {
      threads[thread] = { ...me, blocked: sem };
      narration = { key: 'n.waitBlock', params: { who, sem, v: sems.values[sem]! } };
    } else {
      advance(thread);
      holders = { ...holders, [sem]: [...(holders[sem] ?? []), thread] };
      narration = { key: 'n.waitPass', params: { who, sem, v: sems.values[sem]! } };
    }
  };
  const doSignal = (sem: string) => {
    const r = semSignal(sems, sem);
    sems = r.set;
    advance(thread);
    {
      // the signaller gives up its unit (or, if it held none, the oldest holder's)
      const h = [...(holders[sem] ?? [])];
      const at = h.indexOf(thread);
      h.splice(at >= 0 ? at : 0, 1);
      holders = { ...holders, [sem]: h };
    }
    if (r.woken !== null) {
      advance(r.woken);
      holders = { ...holders, [sem]: [...(holders[sem] ?? []), r.woken] };
      narration = {
        key: 'n.signalWake',
        params: { who, sem, v: sems.values[sem]!, m: scn.names[r.woken] ?? `T${r.woken + 1}` },
      };
    } else {
      narration = { key: 'n.signal', params: { who, sem, v: sems.values[sem]! } };
    }
  };

  switch (op.kind) {
    case 'wait':
      doWait(op.sem);
      break;
    case 'signal':
      doSignal(op.sem);
      break;
    case 'add':
      vars = { ...vars, [op.v]: (vars[op.v] ?? 0) + op.d };
      advance(thread);
      narration = { key: 'n.add', params: { who, var: op.v, v: vars[op.v]! } };
      break;
    case 'ifWait':
      if ((vars[op.v] ?? 0) === op.eq) doWait(op.sem);
      else {
        advance(thread);
        narration = { key: 'n.skip', params: { who, var: op.v, v: vars[op.v] ?? 0 } };
      }
      break;
    case 'ifSignal':
      if ((vars[op.v] ?? 0) === op.eq) doSignal(op.sem);
      else {
        advance(thread);
        narration = { key: 'n.skip', params: { who, var: op.v, v: vars[op.v] ?? 0 } };
      }
      break;
    case 'goto':
      threads[thread] = { ...me, pc: op.to, spinning: false };
      narration = { key: 'n.goto', params: { who, to: op.to, line: progOpText(op) } };
      break;
    case 'tryWait':
      if ((sems.values[op.sem] ?? 0) > 0) {
        doWait(op.sem); // cannot block: the value is positive
      } else {
        threads[thread] = { ...me, pc: op.fail, blocked: null, spinning: false };
        narration = { key: 'n.tryFail', params: { who, sem: op.sem } };
      }
      break;
    case 'work':
      log = [...log, `${who}:${op.label}`];
      advance(thread);
      narration = { key: 'n.work', params: { who, label: op.label } };
      break;
    case 'lock':
      if ((vars[op.v] ?? 0) === 0) {
        vars = { ...vars, [op.v]: 1 };
        advance(thread);
        narration = { key: 'n.lockAcquire', params: { who, var: op.v, fn: LOCK_FN[op.style] } };
      } else {
        spin();
        narration = { key: 'n.lockSpin', params: { who, var: op.v, fn: LOCK_FN[op.style] } };
      }
      break;
    case 'store':
      vars = { ...vars, [op.v]: op.value };
      advance(thread);
      narration = { key: 'n.store', params: { who, var: op.v, v: op.value } };
      break;
    case 'ticket': {
      const mine = vars[op.v] ?? 0;
      vars = { ...vars, [op.v]: mine + 1 };
      threads[thread] = { ...me, locals: { ...me.locals, [op.local]: mine } };
      advance(thread);
      narration = { key: 'n.ticket', params: { who, var: op.v, v: mine } };
      break;
    }
    case 'spinTurn':
      if ((vars[op.v] ?? 0) === (me.locals[op.local] ?? 0)) {
        advance(thread);
        narration = { key: 'n.turnPass', params: { who, var: op.v, v: vars[op.v] ?? 0 } };
      } else {
        spin();
        narration = {
          key: 'n.spinTurn',
          params: { who, var: op.v, v: vars[op.v] ?? 0, mine: me.locals[op.local] ?? 0 },
        };
      }
      break;
    case 'spinWhile':
      if ((vars[op.v] ?? 0) !== op.eq) {
        advance(thread);
        narration = { key: 'n.turnPass', params: { who, var: op.v, v: vars[op.v] ?? 0 } };
      } else {
        spin();
        narration = { key: 'n.spinWhile', params: { who, var: op.v, v: vars[op.v] ?? 0 } };
      }
      break;
  }
  const inside = computeInside(scn, threads);
  const next: ProgState = {
    ...state,
    sems,
    vars,
    threads,
    inside,
    last: thread,
    log,
    holders,
    deadlock: isDeadlocked(scn, threads, vars),
    violated: state.violated || (scn.forbidden?.(inside) ?? false),
  };
  if (scn.track) {
    const extra = scn.track(state, next, thread);
    const counters = { ...state.counters };
    for (const [k, v] of Object.entries(extra)) counters[k] = (counters[k] ?? 0) + v;
    next.counters = counters;
  }
  if (scn.resetCounters) {
    const names = scn.resetCounters(state, next, thread);
    if (names.length > 0) {
      const counters = { ...next.counters };
      for (const n of names) counters[n] = 0;
      next.counters = counters;
    }
  }
  return { state: next, narration: narration!, marks, changed: true };
}

export interface ProgExploration {
  states: number;
  deadlock: boolean;
  violation: boolean;
  /** Every thread can finish in some schedule. */
  completes: boolean;
  /** Maximum of each counter over all reachable states. */
  maxCounters: Record<string, number>;
  deadlockPath: number[] | null;
  violationPath: number[] | null;
  truncated: boolean;
}

/** Holders as sorted lists, so that the order in which units were taken does not split states. */
function sortedHolders(s: ProgState) {
  return Object.entries(s.holders).map(([k, h]) => [k, [...h].sort((a, b) => a - b)]);
}

export const EXPLORE_CAP = 80000;

/** Breadth-first search over all interleavings (only state-changing steps are followed). */
export function exploreProgram(scn: ProgScenario): ProgExploration {
  const key = (s: ProgState) =>
    JSON.stringify([
      s.threads,
      s.sems.values,
      s.sems.queues,
      s.vars,
      s.violated,
      s.counters,
      sortedHolders(s),
    ]);
  const start = initialProgState(scn);
  const parent = new Map<string, { from: string | null; via: number | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: ProgState[] = [start];
  const out: ProgExploration = {
    states: 0,
    deadlock: false,
    violation: false,
    completes: false,
    maxCounters: {},
    deadlockPath: null,
    violationPath: null,
    truncated: false,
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
  for (let head = 0; head < queue.length; head++) {
    const st = queue[head]!;
    const k = key(st);
    if (st.deadlock && !out.deadlock) {
      out.deadlock = true;
      out.deadlockPath = pathTo(k);
    }
    if (st.violated && !out.violation) {
      out.violation = true;
      out.violationPath = pathTo(k);
    }
    for (const [c, v] of Object.entries(st.counters)) {
      out.maxCounters[c] = Math.max(out.maxCounters[c] ?? 0, v);
    }
    if (scn.threads.every((_, i) => runnable(scn, st, i) === 'done')) out.completes = true;
    for (let i = 0; i < scn.threads.length; i++) {
      if (runnable(scn, st, i) !== 'ok') continue;
      const t = stepProgram(scn, st, i);
      const nk = key(t.state);
      if (parent.has(nk)) continue;
      if (queue.length >= EXPLORE_CAP) {
        out.truncated = true;
        continue;
      }
      parent.set(nk, { from: k, via: i });
      queue.push(t.state);
    }
  }
  out.states = queue.length;
  return out;
}

/** Source text of an operation (code, not translated). */
export function progOpText(op: ProgOp): string {
  switch (op.kind) {
    case 'wait':
      return `wait(${op.sem});`;
    case 'signal':
      return `signal(${op.sem});`;
    case 'add':
      return op.text ?? `${op.v} ${op.d >= 0 ? '+=' : '-='} ${Math.abs(op.d)};`;
    case 'ifWait':
      return `if (${op.v} == ${op.eq}) wait(${op.sem});`;
    case 'ifSignal':
      return `if (${op.v} == ${op.eq}) signal(${op.sem});`;
    case 'goto':
      return op.text ?? `goto @${op.to};`;
    case 'tryWait':
      return op.text ?? `if (!trylock(${op.sem})) goto @${op.fail};`;
    case 'work':
      return op.text ?? op.label;
    case 'lock':
      return op.style === 'tas'
        ? `while (test_and_set(&${op.v})) ;`
        : op.style === 'cas'
          ? `while (compare_and_swap(&${op.v}, 0, 1) != 0) ;`
          : `do swap(&${op.v}, &key); while (key);`;
    case 'store':
      return op.text ?? `${op.v} = ${op.value};`;
    case 'ticket':
      return op.text ?? `${op.local} = fetch_and_add(&${op.v}, 1);`;
    case 'spinTurn':
      return `while (${op.v} != ${op.local}) ;`;
    case 'spinWhile':
      return `while (${op.v} == ${op.eq}) ;`;
  }
}
