import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Two threads update one shared counter: T1 runs `counter++`, T2 runs `counter--`.
 * Each statement is compiled into load / compute / store on a private register. The learner (or a
 * preset) chooses which thread executes its next instruction, i.e. picks the interleaving.
 *
 * With a mutex, `lock` is the first instruction and `unlock` the last; a thread whose next
 * instruction is `lock` while the other holds the mutex is blocked and cannot be stepped.
 */

export type Mode = 'race' | 'mutex';
export type ThreadId = 0 | 1;
export type Op = 'lock' | 'load' | 'compute' | 'store' | 'unlock';

export const INITIAL_COUNTER = 7;
/** Net effect each thread intends to apply to the counter. */
export const DELTA: Record<ThreadId, 1 | -1> = { 0: 1, 1: -1 };
export const LIMITS = { maxActions: 40 } as const;

/** A step by one thread. If that thread cannot run (blocked or finished) the step changes nothing. */
export interface Action {
  thread: ThreadId;
}

export interface ThreadState {
  /** Index of the next instruction. */
  pc: number;
  /** Private register; null until the first load. */
  reg: number | null;
}

export interface State {
  mode: Mode;
  counter: number;
  threads: readonly [ThreadState, ThreadState];
  /** Which thread holds the mutex (mutex mode only). */
  holder: ThreadId | null;
  /** Thread that executed the latest step (null at the start or on a no-op). */
  last: ThreadId | null;
  /** Both threads finished: whether the counter equals the expected value. */
  correct: boolean | null;
}

export const PROGRAMS: Record<Mode, readonly Op[]> = {
  race: ['load', 'compute', 'store'],
  mutex: ['lock', 'load', 'compute', 'store', 'unlock'],
};

export const EXPECTED = INITIAL_COUNTER; // one ++ and one -- cancel out

/** Instruction text as shown on the stage (code, not translated). */
export function instrText(thread: ThreadId, op: Op): string {
  const r = `r${thread + 1}`;
  switch (op) {
    case 'lock':
      return 'lock(&m)';
    case 'load':
      return `${r} = counter`;
    case 'compute':
      return `${r} = ${r} ${DELTA[thread] === 1 ? '+' : '−'} 1`;
    case 'store':
      return `counter = ${r}`;
    case 'unlock':
      return 'unlock(&m)';
  }
}

export function initialState(mode: Mode): State {
  return {
    mode,
    counter: INITIAL_COUNTER,
    threads: [
      { pc: 0, reg: null },
      { pc: 0, reg: null },
    ],
    holder: null,
    last: null,
    correct: null,
  };
}

export function nextOp(state: State, thread: ThreadId): Op | null {
  const prog = PROGRAMS[state.mode];
  const pc = state.threads[thread].pc;
  return pc < prog.length ? prog[pc]! : null;
}

export type Runnable = 'ok' | 'done' | 'blocked';

export function runnable(state: State, thread: ThreadId): Runnable {
  const op = nextOp(state, thread);
  if (op === null) return 'done';
  if (op === 'lock' && state.holder !== null) return 'blocked';
  return 'ok';
}

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks?: readonly string[];
}

export function stepThread(state: State, thread: ThreadId): Transition {
  const n = thread + 1;
  const status = runnable(state, thread);
  if (status === 'done') {
    return { state: { ...state, last: null }, narration: { key: 'step.done', params: { n } } };
  }
  if (status === 'blocked') {
    return {
      state: { ...state, last: null },
      narration: { key: 'step.blocked', params: { n, m: state.holder! + 1 } },
      marks: [`t${n}-lock`],
    };
  }
  const op = nextOp(state, thread)!;
  const me = state.threads[thread];
  let counter = state.counter;
  let reg = me.reg;
  let holder = state.holder;
  let narration: Transition['narration'];
  switch (op) {
    case 'lock':
      holder = thread;
      narration = { key: 'step.lock', params: { n } };
      break;
    case 'load':
      reg = state.counter;
      narration = { key: 'step.load', params: { n, v: reg } };
      break;
    case 'compute':
      reg = (me.reg ?? 0) + DELTA[thread];
      narration = {
        key: DELTA[thread] === 1 ? 'step.inc' : 'step.dec',
        params: { n, v: reg },
      };
      break;
    case 'store':
      counter = me.reg ?? 0;
      narration = { key: 'step.store', params: { n, v: counter } };
      break;
    case 'unlock':
      holder = null;
      narration = { key: 'step.unlock', params: { n } };
      break;
  }
  const threads: [ThreadState, ThreadState] = [state.threads[0], state.threads[1]];
  threads[thread] = { pc: me.pc + 1, reg };
  const prog = PROGRAMS[state.mode];
  const bothDone = threads[0].pc >= prog.length && threads[1].pc >= prog.length;
  return {
    state: {
      ...state,
      counter,
      threads,
      holder,
      last: thread,
      correct: bothDone ? counter === EXPECTED : null,
    },
    narration,
    marks: [`t${n}-${op}`],
  };
}

export function simulate(actions: readonly Action[], mode: Mode): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(mode), narration: { key: 'step.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => stepThread(state, action.thread),
  );
}

export interface Outcome {
  /** Final counter value. */
  value: number;
  /** Number of distinct interleavings that end with this value. */
  count: number;
  /** One such interleaving, as a list of thread ids. */
  example: ThreadId[];
}

/**
 * Exhaustively explores every interleaving (only runnable threads can be chosen) and groups them
 * by final counter value. 20 schedules without the lock, 2 with it.
 */
export function enumerateOutcomes(mode: Mode): { outcomes: Outcome[]; total: number } {
  const found = new Map<number, Outcome>();
  let total = 0;
  const walk = (state: State, path: ThreadId[]) => {
    const choices = ([0, 1] as const).filter((t) => runnable(state, t) === 'ok');
    if (choices.length === 0) {
      total++;
      const hit = found.get(state.counter);
      if (hit) hit.count++;
      else found.set(state.counter, { value: state.counter, count: 1, example: path });
      return;
    }
    for (const t of choices) walk(stepThread(state, t).state, [...path, t]);
  };
  walk(initialState(mode), []);
  return { outcomes: [...found.values()].sort((a, b) => a.value - b.value), total };
}
