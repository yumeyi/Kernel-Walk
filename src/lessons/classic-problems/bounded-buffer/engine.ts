import { buildActionTrace } from '@/engine/actionTrace';
import { createSems, semSignal, semWait, type SemSet } from '@/engine/semaphore';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Bounded buffer (producer–consumer) with a circular buffer of `capacity` slots and the three
 * classic semaphores: empty (free slots), full (filled slots), mutex (buffer access).
 * The producer makes ROUNDS items, the consumer takes ROUNDS items.
 *
 * Scenarios:
 *  - correct:  P: wait(empty) wait(mutex) … ; C: wait(full) wait(mutex) …
 *  - deadlock: the producer takes the mutex *before* waiting for a free slot.
 *  - overflow: the producer never waits for a free slot (no `empty` semaphore).
 */

export const SCENARIOS = ['correct', 'deadlock', 'overflow'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

/** More rounds than slots, so even the largest buffer fills up and the bugs can show. */
export const LIMITS = { minCapacity: 1, maxCapacity: 6, maxActions: 160, rounds: 8 } as const;

export type Op =
  | { kind: 'produce' | 'insert' | 'remove' | 'consume' }
  | { kind: 'wait' | 'signal'; sem: 'empty' | 'full' | 'mutex' };

const w = (sem: 'empty' | 'full' | 'mutex'): Op => ({ kind: 'wait', sem });
const s = (sem: 'empty' | 'full' | 'mutex'): Op => ({ kind: 'signal', sem });

export const PROGRAMS: Record<ScenarioId, readonly [readonly Op[], readonly Op[]]> = {
  correct: [
    [{ kind: 'produce' }, w('empty'), w('mutex'), { kind: 'insert' }, s('mutex'), s('full')],
    [w('full'), w('mutex'), { kind: 'remove' }, s('mutex'), s('empty'), { kind: 'consume' }],
  ],
  deadlock: [
    [{ kind: 'produce' }, w('mutex'), w('empty'), { kind: 'insert' }, s('mutex'), s('full')],
    [w('full'), w('mutex'), { kind: 'remove' }, s('mutex'), s('empty'), { kind: 'consume' }],
  ],
  overflow: [
    [{ kind: 'produce' }, w('mutex'), { kind: 'insert' }, s('mutex'), s('full')],
    // no `empty` semaphore exists in this version, so the consumer has nothing to signal
    [w('full'), w('mutex'), { kind: 'remove' }, s('mutex'), { kind: 'consume' }],
  ],
};

export type Who = 0 | 1; // 0 = producer, 1 = consumer

export interface ThreadState {
  pc: number;
  /** Completed loop iterations. */
  iter: number;
  blocked: string | null;
  /** The item the thread currently holds (produced but not inserted / removed but not consumed). */
  item: number | null;
}

export interface State {
  scenario: ScenarioId;
  capacity: number;
  /** Slot contents: item id or null. */
  slots: readonly (number | null)[];
  inIdx: number;
  outIdx: number;
  sems: SemSet;
  threads: readonly [ThreadState, ThreadState];
  produced: number;
  consumed: readonly number[];
  /** An unread item was overwritten (buffer overflow). */
  lost: number;
  /** The consumer read an empty slot. */
  underflow: boolean;
  deadlock: boolean;
  last: Who | null;
}

export interface Action {
  who: Who;
}

export function clampCapacity(v: number): number {
  return Math.max(
    LIMITS.minCapacity,
    Math.min(LIMITS.maxCapacity, Number.isFinite(v) ? Math.round(v) : 3),
  );
}

export function opText(op: Op): string {
  switch (op.kind) {
    case 'produce':
      return 'item = produce();';
    case 'insert':
      return 'buffer[in] = item; in = (in + 1) % N;';
    case 'remove':
      return 'item = buffer[out]; out = (out + 1) % N;';
    case 'consume':
      return 'consume(item);';
    case 'wait':
      return `wait(&${op.sem});`;
    case 'signal':
      return `signal(&${op.sem});`;
  }
}

export function opAt(state: State, who: Who): Op | undefined {
  const t = state.threads[who];
  if (t.iter >= LIMITS.rounds) return undefined;
  return PROGRAMS[state.scenario][who][t.pc];
}

export function initialState(scenario: ScenarioId, capacityRaw: number): State {
  const capacity = clampCapacity(capacityRaw);
  return {
    scenario,
    capacity,
    slots: Array.from({ length: capacity }, () => null),
    inIdx: 0,
    outIdx: 0,
    sems: createSems({ empty: capacity, full: 0, mutex: 1 }),
    threads: [
      { pc: 0, iter: 0, blocked: null, item: null },
      { pc: 0, iter: 0, blocked: null, item: null },
    ],
    produced: 0,
    consumed: [],
    lost: 0,
    underflow: false,
    deadlock: false,
    last: null,
  };
}

export type Runnable = 'ok' | 'done' | 'blocked';

export function runnable(state: State, who: Who): Runnable {
  if (opAt(state, who) === undefined) return 'done';
  return state.threads[who].blocked !== null ? 'blocked' : 'ok';
}

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks?: readonly string[];
  changed: boolean;
}

const name = (who: Who) => (who === 0 ? 'p' : 'c');

/** The producer's loop is shorter in the overflow scenario, so `advance` needs the real length. */
function advanceIn(state: State, who: Who, t: ThreadState): ThreadState {
  const len = PROGRAMS[state.scenario][who].length;
  const last = t.pc + 1 >= len;
  return { ...t, pc: last ? 0 : t.pc + 1, iter: last ? t.iter + 1 : t.iter, blocked: null };
}

function isDeadlocked(state: State): boolean {
  let unfinished = 0;
  for (const who of [0, 1] as const) {
    const st = runnable(state, who);
    if (st === 'done') continue;
    unfinished++;
    if (st === 'ok') return false;
  }
  return unfinished > 0;
}

export function stepThread(state: State, who: Who): Transition {
  const status = runnable(state, who);
  const label = who === 0 ? 'P' : 'C';
  if (status === 'done') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.done', params: { who: label } },
      changed: false,
    };
  }
  const me = state.threads[who];
  const op = opAt(state, who)!;
  const mark = `${name(who)}${me.pc}`;
  if (status === 'blocked') {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.blocked', params: { who: label, sem: me.blocked! } },
      marks: [mark],
      changed: false,
    };
  }
  let sems = state.sems;
  const slots = [...state.slots];
  let inIdx = state.inIdx;
  let outIdx = state.outIdx;
  let produced = state.produced;
  let consumed = state.consumed;
  let lost = state.lost;
  let underflow = state.underflow;
  const threads: [ThreadState, ThreadState] = [state.threads[0], state.threads[1]];
  let mine = me;
  let narration: Transition['narration'];
  switch (op.kind) {
    case 'produce':
      produced++;
      mine = { ...mine, item: produced };
      narration = { key: 'n.produce', params: { item: produced } };
      mine = advanceIn(state, who, mine);
      break;
    case 'consume':
      narration =
        mine.item === null
          ? { key: 'n.underflowConsume' }
          : { key: 'n.consume', params: { item: mine.item } };
      // An item counts as consumed when consume(item) runs, not when it leaves its slot.
      if (mine.item !== null) consumed = [...consumed, mine.item];
      mine = advanceIn(state, who, { ...mine, item: null });
      break;
    case 'insert': {
      const overwrite = slots[inIdx] !== null;
      if (overwrite) lost++;
      narration = overwrite
        ? { key: 'n.overflow', params: { item: mine.item ?? 0, slot: inIdx, old: slots[inIdx]! } }
        : { key: 'n.insert', params: { item: mine.item ?? 0, slot: inIdx } };
      slots[inIdx] = mine.item;
      inIdx = (inIdx + 1) % state.capacity;
      mine = advanceIn(state, who, { ...mine, item: null });
      break;
    }
    case 'remove': {
      const item = slots[outIdx] ?? null;
      if (item === null) {
        underflow = true;
        narration = { key: 'n.underflow', params: { slot: outIdx } };
      } else {
        narration = { key: 'n.remove', params: { item, slot: outIdx } };
      }
      slots[outIdx] = null;
      outIdx = (outIdx + 1) % state.capacity;
      mine = advanceIn(state, who, { ...mine, item });
      break;
    }
    case 'wait': {
      const r = semWait(sems, op.sem, who);
      sems = r.set;
      if (r.blocked) {
        mine = { ...mine, blocked: op.sem };
        narration = {
          key: 'n.waitBlock',
          params: { who: label, sem: op.sem, v: sems.values[op.sem]! },
        };
      } else {
        mine = advanceIn(state, who, mine);
        narration = {
          key: 'n.waitPass',
          params: { who: label, sem: op.sem, v: sems.values[op.sem]! },
        };
      }
      break;
    }
    case 'signal': {
      const r = semSignal(sems, op.sem);
      sems = r.set;
      mine = advanceIn(state, who, mine);
      if (r.woken !== null) {
        const other = r.woken as Who;
        threads[other] = advanceIn(state, other, threads[other]);
        narration = {
          key: 'n.signalWake',
          params: { by: label, sem: op.sem, v: sems.values[op.sem]!, who: other === 0 ? 'P' : 'C' },
        };
      } else {
        narration = {
          key: 'n.signal',
          params: { who: label, sem: op.sem, v: sems.values[op.sem]! },
        };
      }
      break;
    }
  }
  threads[who] = mine;
  const next: State = {
    ...state,
    slots,
    inIdx,
    outIdx,
    sems,
    threads,
    produced,
    consumed,
    lost,
    underflow,
    last: who,
    deadlock: false,
  };
  next.deadlock = isDeadlocked(next);
  return { state: next, narration, marks: [mark], changed: true };
}

export function simulate(
  actions: readonly Action[],
  scenario: ScenarioId,
  capacity: number,
): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(scenario, capacity), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => stepThread(state, action.who),
  );
}

export interface Exploration {
  states: number;
  deadlock: boolean;
  overflow: boolean;
  underflow: boolean;
  /** Some schedule lets both threads finish all their rounds. */
  completes: boolean;
  truncated: boolean;
  deadlockPath: Who[] | null;
  overflowPath: Who[] | null;
}

export const EXPLORE_CAP = 60000;

export function explore(scenario: ScenarioId, capacity: number): Exploration {
  const start = initialState(scenario, capacity);
  const key = (st: State) =>
    JSON.stringify([
      st.slots,
      st.inIdx,
      st.outIdx,
      st.sems.values,
      st.sems.queues,
      st.threads,
      st.produced,
      st.lost,
    ]);
  const parent = new Map<string, { from: string | null; via: Who | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: State[] = [start];
  const out: Exploration = {
    states: 0,
    deadlock: false,
    overflow: false,
    underflow: false,
    completes: false,
    truncated: false,
    deadlockPath: null,
    overflowPath: null,
  };
  const pathTo = (k: string): Who[] => {
    const path: Who[] = [];
    for (let cur: string | null = k; cur;) {
      const e: { from: string | null; via: Who | null } = parent.get(cur)!;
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
    if (st.lost > 0 && !out.overflow) {
      out.overflow = true;
      out.overflowPath = pathTo(k);
    }
    if (st.underflow) out.underflow = true;
    if (runnable(st, 0) === 'done' && runnable(st, 1) === 'done') out.completes = true;
    for (const who of [0, 1] as const) {
      if (runnable(st, who) !== 'ok') continue;
      const t = stepThread(st, who);
      const nk = key(t.state);
      if (parent.has(nk)) continue;
      if (queue.length >= EXPLORE_CAP) {
        out.truncated = true;
        continue;
      }
      parent.set(nk, { from: k, via: who });
      queue.push(t.state);
    }
  }
  out.states = queue.length;
  return out;
}
