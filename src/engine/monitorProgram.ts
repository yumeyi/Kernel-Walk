/**
 * A small interpreter for threads that coordinate with a mutex and condition variables (a monitor
 * built from pthread-style primitives), with Mesa or Hoare signaling semantics. It exhaustively
 * explores interleavings like `semProgram`, so lessons can verify a protocol and get
 * counterexample schedules.
 *
 * Mutex: `lock` blocks if the mutex is held; `unlock` makes the first queued thread *retry* (it
 * must win the mutex again, so a newly arriving thread can barge in first).
 * Condition variables (`wait` releases the mutex, sleeps, and re-acquires it on wake-up):
 *  - Mesa:  signal moves one sleeper to "retry"; the signaller keeps the mutex. The woken thread
 *           competes for the mutex again, so the condition may no longer hold: a `while` guard
 *           re-checks it, an `if` guard does not.
 *  - Hoare: signal hands the mutex to the sleeper at once; the signaller waits on an urgent queue
 *           and continues after the sleeper releases the mutex. The condition still holds.
 */

export type MonKey =
  | 'n.init'
  | 'n.lock'
  | 'n.lockBlock'
  | 'n.unlock'
  | 'n.unlockWake'
  | 'n.unlockRetry'
  | 'n.waitSleep'
  | 'n.waitSkip'
  | 'n.retryAcquire'
  | 'n.lockAcquire'
  | 'n.retryBlock'
  | 'n.signalWake'
  | 'n.signalHoare'
  | 'n.signalNone'
  | 'n.broadcast'
  | 'n.set'
  | 'n.add'
  | 'n.copy'
  | 'n.jump'
  | 'n.jumpNot'
  | 'n.goto'
  | 'n.work'
  | 'n.blocked'
  | 'n.done'
  | 'n.urgent';

export type Cmp = 'eq' | 'ne' | 'lt' | 'ge';
export interface Cond {
  v: string;
  cmp: Cmp;
  /** A constant or the name of a thread-local variable. */
  to: number | { local: string };
}

export type MonOp =
  | { kind: 'lock' | 'unlock'; m: string }
  /** `while (cond) wait(cv, m);` (guard 'while') or `if (cond) wait(cv, m);` (guard 'if') */
  | { kind: 'wait'; cv: string; m: string; cond: Cond; guard: 'while' | 'if' }
  | { kind: 'signal' | 'broadcast'; cv: string }
  | { kind: 'set'; v: string; value: number }
  | { kind: 'add'; v: string; d: number }
  /** local = v */
  | { kind: 'copy'; v: string; local: string }
  /** Jump to `to` (an op index), only if `cond` holds when given. */
  | { kind: 'jump'; to: number; cond?: Cond }
  | { kind: 'work'; label: string; tag: string };

export interface MonScenario {
  semantics: 'mesa' | 'hoare';
  mutexes: readonly string[];
  cvs: readonly string[];
  vars: Record<string, number>;
  names: readonly string[];
  threads: readonly (readonly MonOp[])[];
  rounds?: number;
  /** A state that should never be reached. */
  bad?: (state: MonState) => boolean;
}

export type Status = 'run' | 'mutexWait' | 'cvSleep' | 'retry' | 'urgent';

export interface MonThread {
  pc: number;
  iter: number;
  status: Status;
  /** Mutex the thread is queued on / will retry for / will resume holding. */
  on: string | null;
  /** What the thread does when it gets the mutex back. */
  resume: 'lock' | 'wait' | null;
  locals: Readonly<Record<string, number>>;
}

export interface MonState {
  owners: Readonly<Record<string, number | null>>;
  /** Threads queued for a mutex (they become "retry" when it is released). */
  entryQueues: Readonly<Record<string, readonly number[]>>;
  /** Hoare: signallers waiting for the monitor to be returned. */
  urgent: Readonly<Record<string, readonly number[]>>;
  cvQueues: Readonly<Record<string, readonly number[]>>;
  vars: Readonly<Record<string, number>>;
  threads: readonly MonThread[];
  inside: readonly (string | null)[];
  last: number | null;
  deadlock: boolean;
  violated: boolean;
  log: readonly string[];
}

export type Runnable = 'ok' | 'done' | 'blocked';

export function opAt(scn: MonScenario, st: MonState, thread: number): MonOp | undefined {
  return scn.threads[thread]?.[st.threads[thread]?.pc ?? -1];
}

export function runnable(scn: MonScenario, st: MonState, thread: number): Runnable {
  const t = st.threads[thread]!;
  if (opAt(scn, st, thread) === undefined) return 'done';
  return t.status === 'run' || t.status === 'retry' ? 'ok' : 'blocked';
}

function holds(
  cond: Cond,
  vars: Readonly<Record<string, number>>,
  locals: Readonly<Record<string, number>>,
) {
  const a = vars[cond.v] ?? 0;
  const b = typeof cond.to === 'number' ? cond.to : (locals[cond.to.local] ?? 0);
  switch (cond.cmp) {
    case 'eq':
      return a === b;
    case 'ne':
      return a !== b;
    case 'lt':
      return a < b;
    case 'ge':
      return a >= b;
  }
}

const empty = (names: readonly string[]) =>
  Object.fromEntries(names.map((n) => [n, [] as number[]]));

function computeInside(scn: MonScenario, threads: readonly MonThread[]): (string | null)[] {
  return threads.map((t, i) => {
    const op = scn.threads[i]?.[t.pc];
    return op?.kind === 'work' && t.status === 'run' ? op.tag : null;
  });
}

export function initialMonState(scn: MonScenario): MonState {
  const threads: MonThread[] = scn.threads.map(() => ({
    pc: 0,
    iter: 0,
    status: 'run',
    on: null,
    resume: null,
    locals: {},
  }));
  const st: MonState = {
    owners: Object.fromEntries(scn.mutexes.map((m) => [m, null])),
    entryQueues: empty(scn.mutexes),
    urgent: empty(scn.mutexes),
    cvQueues: empty(scn.cvs),
    vars: { ...scn.vars },
    threads,
    inside: computeInside(scn, threads),
    last: null,
    deadlock: false,
    violated: false,
    log: [],
  };
  return { ...st, violated: scn.bad?.(st) ?? false };
}

export interface MonTransition {
  state: MonState;
  narration: { key: MonKey; params: Record<string, string | number | readonly string[]> };
  marks: string[];
  changed: boolean;
}

export function stepMonitor(scn: MonScenario, state: MonState, thread: number): MonTransition {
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
      narration: { key: 'n.blocked', params: { who, on: me.on ?? '' } },
      marks,
      changed: false,
    };
  }
  const rounds = scn.rounds ?? 1;
  const owners = { ...state.owners };
  let entryQueues = { ...state.entryQueues };
  let urgent = { ...state.urgent };
  let cvQueues = { ...state.cvQueues };
  let vars = state.vars;
  let log = state.log;
  const threads = [...state.threads];
  let narration: MonTransition['narration'];

  const advance = (i: number, to?: number) => {
    const t = threads[i]!;
    const len = scn.threads[i]!.length;
    const next = to ?? t.pc + 1;
    const end = next >= len;
    threads[i] = {
      ...t,
      pc: end && t.iter + 1 >= rounds ? len : end ? 0 : next,
      iter: end ? t.iter + 1 : t.iter,
      status: 'run',
      on: null,
      resume: null,
    };
  };

  /** The owner gives the mutex up: urgent signallers first (Hoare), else a queued thread may retry. */
  const release = (m: string): { next: string; urgent: boolean } => {
    owners[m] = null;
    const u = urgent[m] ?? [];
    if (u.length > 0) {
      const next = u[0]!;
      urgent = { ...urgent, [m]: u.slice(1) };
      owners[m] = next;
      advance(next); // continues after its signal()
      return { next: scn.names[next] ?? `T${next + 1}`, urgent: true };
    }
    const q = entryQueues[m] ?? [];
    if (q.length > 0) {
      const next = q[0]!;
      entryQueues = { ...entryQueues, [m]: q.slice(1) };
      threads[next] = { ...threads[next]!, status: 'retry' };
      return { next: scn.names[next] ?? `T${next + 1}`, urgent: false };
    }
    return { next: '', urgent: false };
  };

  /** Names of the threads already woken and competing for mutex m. */
  const retrying = (m: string): string[] =>
    threads.flatMap((t, i) =>
      t.status === 'retry' && t.on === m ? [scn.names[i] ?? `T${i + 1}`] : [],
    );

  /** Try to take mutex m for a thread that is locking or re-acquiring. */
  const acquire = (m: string, resume: 'lock' | 'wait'): boolean => {
    if (owners[m] === null) {
      owners[m] = thread;
      return true;
    }
    entryQueues = { ...entryQueues, [m]: [...(entryQueues[m] ?? []), thread] };
    threads[thread] = { ...me, status: 'mutexWait', on: m, resume };
    return false;
  };

  if (me.status === 'retry') {
    // The thread was woken (by unlock or signal) and must win the mutex again.
    const m = me.on!;
    if (acquire(m, me.resume!)) {
      const guard = op.kind === 'wait' ? op.guard : 'while';
      if (me.resume === 'wait' && guard === 'while') {
        threads[thread] = { ...me, status: 'run', on: null, resume: null }; // re-check the condition
      } else {
        advance(thread);
      }
      // a thread that queued at lock(m) never held m and has no condition to check
      narration = {
        key: me.resume === 'lock' ? 'n.lockAcquire' : 'n.retryAcquire',
        params: { who, m },
      };
    } else {
      narration = { key: 'n.retryBlock', params: { who, m } };
    }
  } else {
    switch (op.kind) {
      case 'lock':
        if (acquire(op.m, 'lock')) {
          advance(thread);
          narration = { key: 'n.lock', params: { who, m: op.m } };
        } else
          narration = {
            key: 'n.lockBlock',
            params: { who, m: op.m, owner: scn.names[owners[op.m]!] ?? '' },
          };
        break;
      case 'unlock': {
        const res = release(op.m);
        advance(thread);
        narration = res.urgent
          ? { key: 'n.urgent', params: { who, m: op.m, next: res.next } }
          : res.next
            ? { key: 'n.unlockWake', params: { who, m: op.m, next: res.next } }
            : retrying(op.m).length > 0
              ? // nobody queued at the entrance, but a woken thread is already competing for m
                { key: 'n.unlockRetry', params: { who, m: op.m, next: retrying(op.m) } }
              : { key: 'n.unlock', params: { who, m: op.m, next: '' } };
        break;
      }
      case 'wait': {
        if (!holds(op.cond, vars, me.locals)) {
          advance(thread);
          narration = {
            key: 'n.waitSkip',
            params: { who, cv: op.cv, v: op.cond.v, value: vars[op.cond.v] ?? 0 },
          };
        } else {
          cvQueues = { ...cvQueues, [op.cv]: [...(cvQueues[op.cv] ?? []), thread] };
          threads[thread] = { ...me, status: 'cvSleep', on: op.m, resume: 'wait' };
          release(op.m);
          narration = {
            key: 'n.waitSleep',
            params: { who, cv: op.cv, m: op.m, v: op.cond.v, value: vars[op.cond.v] ?? 0 },
          };
        }
        break;
      }
      case 'signal':
      case 'broadcast': {
        const q = cvQueues[op.cv] ?? [];
        if (q.length === 0) {
          advance(thread);
          narration = { key: 'n.signalNone', params: { who, cv: op.cv } };
          break;
        }
        const woken =
          op.kind === 'broadcast' || scn.semantics === 'mesa'
            ? op.kind === 'broadcast'
              ? q
              : [q[0]!]
            : [q[0]!];
        cvQueues = { ...cvQueues, [op.cv]: q.slice(woken.length) };
        if (scn.semantics === 'hoare' && op.kind === 'signal') {
          const w = woken[0]!;
          const m = threads[w]!.on!;
          // the sleeper gets the monitor at once and continues after its wait(); we wait for it
          owners[m] = w;
          advance(w);
          urgent = { ...urgent, [m]: [thread, ...(urgent[m] ?? [])] };
          threads[thread] = { ...threads[thread]!, status: 'urgent', on: m };
          narration = {
            key: 'n.signalHoare',
            params: { who, cv: op.cv, m: scn.names[w] ?? `T${w + 1}` },
          };
        } else {
          for (const w of woken) threads[w] = { ...threads[w]!, status: 'retry' };
          advance(thread);
          narration = {
            key: op.kind === 'broadcast' ? 'n.broadcast' : 'n.signalWake',
            params: {
              who,
              cv: op.cv,
              // an array: `t` joins it with the locale's list separator (「T1、T2」)
              m: woken.map((w) => scn.names[w] ?? `T${w + 1}`),
              n: woken.length,
            },
          };
        }
        break;
      }
      case 'set':
        vars = { ...vars, [op.v]: op.value };
        advance(thread);
        narration = { key: 'n.set', params: { who, v: op.v, value: op.value } };
        break;
      case 'add':
        vars = { ...vars, [op.v]: (vars[op.v] ?? 0) + op.d };
        advance(thread);
        narration = { key: 'n.add', params: { who, v: op.v, value: vars[op.v]! } };
        break;
      case 'copy':
        threads[thread] = { ...me, locals: { ...me.locals, [op.local]: vars[op.v] ?? 0 } };
        advance(thread);
        narration = { key: 'n.copy', params: { who, local: op.local, value: vars[op.v] ?? 0 } };
        break;
      case 'jump':
        // Step numbers in narration are 1-based, as in the numbered op list.
        if (!op.cond) {
          advance(thread, op.to);
          narration = { key: 'n.goto', params: { who, to: op.to + 1 } };
        } else if (holds(op.cond, vars, me.locals)) {
          advance(thread, op.to);
          narration = { key: 'n.jump', params: { who, to: op.to + 1 } };
        } else {
          advance(thread);
          narration = { key: 'n.jumpNot', params: { who, to: me.pc + 2 } };
        }
        break;
      case 'work':
        log = [...log, `${who}:${op.label}`];
        advance(thread);
        narration = { key: 'n.work', params: { who, label: op.label } };
        break;
    }
  }

  const inside = computeInside(scn, threads);
  const next: MonState = {
    ...state,
    owners,
    entryQueues,
    urgent,
    cvQueues,
    vars,
    threads,
    inside,
    last: thread,
    log,
    deadlock: false,
    violated: state.violated,
  };
  next.deadlock =
    scn.threads.some((_, i) => opAt(scn, next, i) !== undefined) &&
    scn.threads.every((_, i) => runnable(scn, next, i) !== 'ok');
  next.violated = state.violated || (scn.bad?.(next) ?? false);
  return { state: next, narration: narration!, marks, changed: true };
}

export interface MonExploration {
  states: number;
  deadlock: boolean;
  violation: boolean;
  completes: boolean;
  truncated: boolean;
  deadlockPath: number[] | null;
  violationPath: number[] | null;
}

export const MON_EXPLORE_CAP = 80000;

export function exploreMonitor(scn: MonScenario): MonExploration {
  const key = (s: MonState) =>
    JSON.stringify([s.threads, s.owners, s.entryQueues, s.urgent, s.cvQueues, s.vars, s.violated]);
  const start = initialMonState(scn);
  const parent = new Map<string, { from: string | null; via: number | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: MonState[] = [start];
  const out: MonExploration = {
    states: 0,
    deadlock: false,
    violation: false,
    completes: false,
    truncated: false,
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
    if (scn.threads.every((_, i) => runnable(scn, st, i) === 'done')) out.completes = true;
    for (let i = 0; i < scn.threads.length; i++) {
      if (runnable(scn, st, i) !== 'ok') continue;
      const t = stepMonitor(scn, st, i);
      const nk = key(t.state);
      if (parent.has(nk)) continue;
      if (queue.length >= MON_EXPLORE_CAP) {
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

const CMP: Record<Cmp, string> = { eq: '==', ne: '!=', lt: '<', ge: '>=' };
export const condText = (c: Cond) =>
  `${c.v} ${CMP[c.cmp]} ${typeof c.to === 'number' ? c.to : c.to.local}`;

/** Source text of an operation (code, not translated). */
export function monOpText(op: MonOp): string {
  switch (op.kind) {
    case 'lock':
      return `lock(&${op.m});`;
    case 'unlock':
      return `unlock(&${op.m});`;
    case 'wait':
      return `${op.guard} (${condText(op.cond)}) wait(&${op.cv}, &${op.m});`;
    case 'signal':
      return `signal(&${op.cv});`;
    case 'broadcast':
      return `broadcast(&${op.cv});`;
    case 'set':
      return `${op.v} = ${op.value};`;
    case 'add':
      return `${op.v} ${op.d >= 0 ? '+=' : '-='} ${Math.abs(op.d)};`;
    case 'copy':
      return `${op.local} = ${op.v};`;
    case 'jump':
      // targets are shown 1-based, like the numbered op list
      return op.cond ? `if (${condText(op.cond)}) goto ${op.to + 1};` : `goto ${op.to + 1};`;
    case 'work':
      return op.label;
  }
}
