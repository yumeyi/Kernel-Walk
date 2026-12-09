import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Two CPUs, shared memory, and (in the TSO model) a FIFO store buffer per CPU, as on x86.
 *  - A store goes into the CPU's own buffer; it reaches memory only when the buffer is drained.
 *  - A load first looks for the newest buffered store to the same address (store forwarding),
 *    otherwise it reads memory — so it can read a value that is older than a store already
 *    executed by another CPU, or by itself in the same program order.
 *  - A fence (mfence) can run only when the CPU's own buffer is empty.
 *  - In the SC model (sequential consistency) a store writes memory immediately.
 * The user chooses the order of steps and drains; the verifier explores all of them.
 * Weaker models (ARM, POWER) also reorder loads and stores more freely; they are described in the
 * lesson text but not simulated.
 */

export const SCENARIOS = ['sb', 'peterson', 'mp'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export const MODELS = ['sc', 'tso'] as const;
export type Model = (typeof MODELS)[number];

export type Op =
  | { kind: 'store'; addr: string; value: number }
  | { kind: 'load'; reg: string; addr: string }
  | { kind: 'fence' }
  /** if (reg == eq) goto `to` */
  | { kind: 'jump'; reg: string; eq: number; to: number }
  /** enter and (on the next step) leave the critical section */
  | { kind: 'cs' };

export const LIMITS = { maxActions: 80 } as const;

const st = (addr: string, value: number): Op => ({ kind: 'store', addr, value });
const ld = (reg: string, addr: string): Op => ({ kind: 'load', reg, addr });
const FENCE: Op = { kind: 'fence' };

/** Peterson's entry section for thread i (j = the other): flag[i]=1; turn=j; [fence]; while (flag[j] && turn==j). */
function peterson(i: 0 | 1, fence: boolean): Op[] {
  const j = 1 - i;
  return [
    st(`flag${i}`, 1),
    st('turn', j),
    ...(fence ? [FENCE] : []),
    ld('a', `flag${j}`),
    { kind: 'jump', reg: 'a', eq: 0, to: fence ? 7 : 6 },
    ld('b', 'turn'),
    { kind: 'jump', reg: 'b', eq: j, to: fence ? 3 : 2 },
    { kind: 'cs' },
    st(`flag${i}`, 0),
  ];
}

export function programs(id: ScenarioId, fence: boolean): [Op[], Op[]] {
  switch (id) {
    case 'sb':
      return [
        [st('x', 1), ...(fence ? [FENCE] : []), ld('r', 'y')],
        [st('y', 1), ...(fence ? [FENCE] : []), ld('r', 'x')],
      ];
    case 'mp':
      return [
        [st('x', 1), ...(fence ? [FENCE] : []), st('y', 1)],
        [ld('r1', 'y'), ld('r2', 'x')],
      ];
    case 'peterson':
      return [peterson(0, fence), peterson(1, fence)];
  }
}

export const NAMES = ['T1', 'T2'] as const;
export const INIT: Record<string, number> = { x: 0, y: 0, flag0: 0, flag1: 0, turn: 0 };

export function shownVars(id: ScenarioId): string[] {
  return id === 'peterson' ? ['flag0', 'flag1', 'turn'] : ['x', 'y'];
}

export interface Buffered {
  addr: string;
  value: number;
}

export interface State {
  scenario: ScenarioId;
  model: Model;
  fence: boolean;
  mem: Readonly<Record<string, number>>;
  buffers: readonly [readonly Buffered[], readonly Buffered[]];
  regs: readonly [Readonly<Record<string, number>>, Readonly<Record<string, number>>];
  pc: readonly [number, number];
  /** Both threads were in the critical section at the same time (Peterson). */
  violated: boolean;
  last: 0 | 1 | null;
}

export type Action = { kind: 'step' | 'drain'; thread: 0 | 1 };

export function initialState(scenario: ScenarioId, model: Model, fence: boolean): State {
  return {
    scenario,
    model,
    fence,
    mem: { ...INIT },
    buffers: [[], []],
    regs: [{}, {}],
    pc: [0, 0],
    violated: false,
    last: null,
  };
}

export function opAt(state: State, thread: 0 | 1): Op | undefined {
  return programs(state.scenario, state.fence)[thread][state.pc[thread]];
}

export type Can = 'ok' | 'done' | 'fence';

export function canStep(state: State, thread: 0 | 1): Can {
  const op = opAt(state, thread);
  if (!op) return 'done';
  if (op.kind === 'fence' && state.buffers[thread].length > 0) return 'fence';
  return 'ok';
}

export const canDrain = (state: State, thread: 0 | 1) => state.buffers[thread].length > 0;

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks: string[];
  changed: boolean;
}

const set = <T>(pair: readonly [T, T], i: 0 | 1, v: T): [T, T] =>
  i === 0 ? [v, pair[1]] : [pair[0], v];

function inCs(state: State, pc: readonly [number, number]): boolean {
  return ([0, 1] as const).every(
    (t) => programs(state.scenario, state.fence)[t][pc[t]]?.kind === 'cs',
  );
}

export function apply(state: State, action: Action): Transition {
  const t = action.thread;
  const name = NAMES[t];
  if (action.kind === 'drain') {
    const buf = state.buffers[t];
    if (buf.length === 0) {
      return {
        state: { ...state, last: null },
        narration: { key: 'n.nothing', params: { who: name } },
        marks: [],
        changed: false,
      };
    }
    const [first, ...rest] = buf;
    return {
      state: {
        ...state,
        mem: { ...state.mem, [first!.addr]: first!.value },
        buffers: set(state.buffers, t, rest),
        last: t,
      },
      narration: { key: 'n.drain', params: { who: name, addr: first!.addr, v: first!.value } },
      marks: ['drain'],
      changed: true,
    };
  }
  const op = opAt(state, t);
  if (!op) {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.done', params: { who: name } },
      marks: [],
      changed: false,
    };
  }
  const mark = `t${t + 1}-${state.pc[t]}`;
  const advance = (pc: number) => set(state.pc, t, pc);
  switch (op.kind) {
    case 'store': {
      if (state.model === 'sc') {
        return {
          state: {
            ...state,
            mem: { ...state.mem, [op.addr]: op.value },
            pc: advance(state.pc[t] + 1),
            last: t,
          },
          narration: { key: 'n.storeSc', params: { who: name, addr: op.addr, v: op.value } },
          marks: [mark],
          changed: true,
        };
      }
      return {
        state: {
          ...state,
          buffers: set(state.buffers, t, [...state.buffers[t], { addr: op.addr, value: op.value }]),
          pc: advance(state.pc[t] + 1),
          last: t,
        },
        narration: { key: 'n.storeBuffered', params: { who: name, addr: op.addr, v: op.value } },
        marks: [mark],
        changed: true,
      };
    }
    case 'load': {
      const buffered = [...state.buffers[t]].reverse().find((b) => b.addr === op.addr);
      const value = buffered ? buffered.value : (state.mem[op.addr] ?? 0);
      const pc = advance(state.pc[t] + 1);
      const regs = set(state.regs, t, { ...state.regs[t], [op.reg]: value });
      const stale =
        !buffered && state.buffers[1 - t]!.some((b) => b.addr === op.addr && b.value !== value);
      return {
        state: { ...state, regs, pc, last: t },
        narration: {
          key: buffered ? 'n.loadForward' : stale ? 'n.loadStale' : 'n.load',
          params: { who: name, reg: op.reg, addr: op.addr, v: value },
        },
        marks: [mark],
        changed: true,
      };
    }
    case 'fence': {
      if (state.buffers[t].length > 0) {
        return {
          state: { ...state, last: null },
          narration: { key: 'n.fenceBlocked', params: { who: name } },
          marks: [mark],
          changed: false,
        };
      }
      return {
        state: { ...state, pc: advance(state.pc[t] + 1), last: t },
        narration: { key: 'n.fence', params: { who: name } },
        marks: [mark],
        changed: true,
      };
    }
    case 'jump': {
      const taken = (state.regs[t][op.reg] ?? 0) === op.eq;
      const pc = advance(taken ? op.to : state.pc[t] + 1);
      // Say where the jump leads: into the critical section, back into the wait loop, or on to
      // the next test.
      const intoCs = programs(state.scenario, state.fence)[t][pc[t]]?.kind === 'cs';
      return {
        state: { ...state, pc, last: t },
        narration: {
          key: intoCs
            ? taken
              ? 'n.jumpTakenCs'
              : 'n.jumpNotCs'
            : taken && op.to <= state.pc[t]
              ? 'n.jumpTakenWait'
              : 'n.jumpNotNext',
          params: { who: name, reg: op.reg, v: state.regs[t][op.reg] ?? 0 },
        },
        marks: [mark],
        changed: true,
      };
    }
    case 'cs': {
      // Being at the cs op means being inside; stepping leaves it.
      const pc = advance(state.pc[t] + 1);
      return {
        state: { ...state, pc, last: t },
        narration: { key: 'n.leaveCs', params: { who: name } },
        marks: [mark],
        changed: true,
      };
    }
  }
}

function withViolation(state: State): State {
  return state.violated || !inCs(state, state.pc) ? state : { ...state, violated: true };
}

export function simulate(
  actions: readonly Action[],
  scenario: ScenarioId,
  model: Model,
  fence: boolean,
): Trace<State, StringKey> {
  const start = withViolation(initialState(scenario, model, fence));
  return buildActionTrace<State, Action, StringKey>(
    { state: start, narration: { key: model === 'sc' ? 'n.initSc' : 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const tr = apply(state, a);
      const next = withViolation(tr.state);
      return {
        state: next,
        narration:
          next.violated && !state.violated ? { key: 'n.violation', params: {} } : tr.narration,
        marks: tr.marks,
      };
    },
  );
}

export interface Outcome {
  /** Printed registers / result. */
  label: string;
}

export interface Exploration {
  states: number;
  /** Final results of all complete runs (all threads finished, buffers drained). */
  outcomes: Outcome[];
  violation: boolean;
  violationPath: Action[] | null;
  truncated: boolean;
}

export const EXPLORE_CAP = 60000;

/** Result label of a finished run, per scenario. */
export function outcomeLabel(state: State): string {
  const r1 = state.regs[0];
  const r2 = state.regs[1];
  switch (state.scenario) {
    case 'sb':
      return `r(T1) = ${r1.r}, r(T2) = ${r2.r}`;
    case 'mp':
      return `r1 = ${r2.r1}, r2 = ${r2.r2}`;
    case 'peterson':
      return state.violated ? 'both entered' : 'exclusive';
  }
}

export function isFinished(state: State): boolean {
  return (
    opAt(state, 0) === undefined &&
    opAt(state, 1) === undefined &&
    state.buffers[0].length === 0 &&
    state.buffers[1].length === 0
  );
}

export function explore(scenario: ScenarioId, model: Model, fence: boolean): Exploration {
  const key = (s: State) => JSON.stringify([s.mem, s.buffers, s.regs, s.pc, s.violated]);
  const start = withViolation(initialState(scenario, model, fence));
  const parent = new Map<string, { from: string | null; via: Action | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: State[] = [start];
  const labels = new Set<string>();
  const out: Exploration = {
    states: 0,
    outcomes: [],
    violation: false,
    violationPath: null,
    truncated: false,
  };
  const pathTo = (k: string): Action[] => {
    const path: Action[] = [];
    for (let cur: string | null = k; cur;) {
      const e: { from: string | null; via: Action | null } = parent.get(cur)!;
      if (e.via) path.push(e.via);
      cur = e.from;
    }
    return path.reverse();
  };
  for (let head = 0; head < queue.length; head++) {
    const s = queue[head]!;
    const k = key(s);
    if (s.violated && !out.violation) {
      out.violation = true;
      out.violationPath = pathTo(k);
    }
    if (isFinished(s)) {
      labels.add(outcomeLabel(s));
    }
    const acts: Action[] = [];
    for (const thread of [0, 1] as const) {
      if (canStep(s, thread) === 'ok') acts.push({ kind: 'step', thread });
      if (canDrain(s, thread)) acts.push({ kind: 'drain', thread });
    }
    for (const a of acts) {
      const next = withViolation(apply(s, a).state);
      const nk = key(next);
      if (parent.has(nk)) continue;
      if (queue.length >= EXPLORE_CAP) {
        out.truncated = true;
        continue;
      }
      parent.set(nk, { from: k, via: a });
      queue.push(next);
    }
  }
  out.states = queue.length;
  out.outcomes = [...labels].sort((a, b) => a.localeCompare(b)).map((label) => ({ label }));
  return out;
}

/**
 * Results that the store buffers add: possible with them (TSO) but not under sequential
 * consistency, for the same program (with or without fences).
 */
export function bufferOnlyOutcomes(scenario: ScenarioId, fence: boolean): Set<string> {
  const sc = new Set(explore(scenario, 'sc', fence).outcomes.map((o) => o.label));
  return new Set(
    explore(scenario, 'tso', fence)
      .outcomes.map((o) => o.label)
      .filter((l) => !sc.has(l)),
  );
}

/** Source text of an operation (code, not translated). */
export function opText(op: Op): string {
  switch (op.kind) {
    case 'store':
      return `${op.addr} = ${op.value};`;
    case 'load':
      return `${op.reg} = ${op.addr};`;
    case 'fence':
      return 'mfence();';
    case 'jump':
      return `if (${op.reg} == ${op.eq}) goto @${op.to};`;
    case 'cs':
      return '/* critical section */';
  }
}
