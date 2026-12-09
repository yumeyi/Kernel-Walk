import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Two processes P0 and P1 run entry / critical / exit / remainder sections forever. Algorithms are
 * written as tiny programs of atomic steps (one shared-memory access each, which is the usual
 * textbook assumption: loads and stores are atomic, nothing bigger is). The learner picks who
 * steps next; `verify()` explores every interleaving and returns counterexamples.
 *
 * Memory-model caveat (see the lesson text): real CPUs reorder store→load, so Peterson's algorithm
 * needs memory barriers or atomics there; this simulator is sequentially consistent.
 */

export const ALGOS = [
  'turn',
  'flag-first',
  'check-first',
  'peterson',
  'bakery',
  'bakery-broken',
] as const;
export type Algo = (typeof ALGOS)[number];

export type ProcId = 0 | 1;
export type Section = 'entry' | 'cs' | 'exit' | 'rem';
export type Vars = Readonly<Record<string, number>>;

export const LIMITS = { maxActions: 60, maxStates: 30000, maxTicket: 4 } as const;

interface Instr {
  section: Section;
  /** Source text of the step (code, not translated). */
  text: (me: ProcId) => string;
  /** If present, the step proceeds only while the guard is true; otherwise it spins. */
  guard?: (v: Vars, me: ProcId, tmp: number) => boolean;
  /** Effect of the step: shared-variable writes and/or the private temporary. */
  effect?: (v: Vars, me: ProcId, tmp: number) => { set?: Record<string, number>; tmp?: number };
}

const other = (p: ProcId): ProcId => (p === 0 ? 1 : 0);
const flag = (p: number) => `flag${p}`;
const number_ = (p: number) => `number${p}`;
const choosing = (p: number) => `choosing${p}`;
/** Display name of a variable, e.g. flag0 → flag[0]. */
export function varLabel(key: string): string {
  const m = /^([a-z]+)(\d)$/.exec(key);
  return m ? `${m[1]}[${m[2]}]` : key;
}
/**
 * A variable's value as the code writes it: `flag` is declared `bool`, so it reads false/true;
 * `turn`, `number` and `choosing` are `int` (L-U09-V-01). One formula for the stage and narration.
 */
export function varText(key: string, v: number): string {
  return key.startsWith('flag') ? String(v !== 0) : String(v);
}

const CS: Instr = { section: 'cs', text: () => '/* critical section */' };
const REM: Instr = { section: 'rem', text: () => '/* remainder section */' };

const bakeryBody = (withChoosing: boolean): Instr[] => [
  ...(withChoosing
    ? [
        {
          section: 'entry' as const,
          text: (me: ProcId) => `choosing[${me}] = 1;`,
          effect: (_v: Vars, me: ProcId) => ({ set: { [choosing(me)]: 1 } }),
        },
      ]
    : []),
  {
    section: 'entry',
    text: (me) => `t = number[${other(me)}];`,
    effect: (v, me) => ({ tmp: v[number_(other(me))]! }),
  },
  {
    section: 'entry',
    text: (me) => `number[${me}] = t + 1;`,
    effect: (_v, me, tmp) => ({ set: { [number_(me)]: tmp + 1 } }),
  },
  ...(withChoosing
    ? [
        {
          section: 'entry' as const,
          text: (me: ProcId) => `choosing[${me}] = 0;`,
          effect: (_v: Vars, me: ProcId) => ({ set: { [choosing(me)]: 0 } }),
        },
        {
          section: 'entry' as const,
          text: (me: ProcId) => `while (choosing[${other(me)}]) ;`,
          guard: (v: Vars, me: ProcId) => v[choosing(other(me))] === 0,
        },
      ]
    : []),
  {
    section: 'entry',
    text: (me) =>
      `while (number[${other(me)}] != 0 && (number[${other(me)}], ${other(me)}) < (number[${me}], ${me})) ;`,
    guard: (v, me) => {
      const o = other(me);
      const no = v[number_(o)]!;
      const nm = v[number_(me)]!;
      // Lexicographic (ticket, id) comparison: the smaller pair goes first.
      const otherFirst = no !== 0 && (no < nm || (no === nm && o < me));
      return !otherFirst;
    },
  },
  CS,
  {
    section: 'exit',
    text: (me) => `number[${me}] = 0;`,
    effect: (_v, me) => ({ set: { [number_(me)]: 0 } }),
  },
  REM,
];

export const PROGRAMS: Record<Algo, readonly Instr[]> = {
  turn: [
    {
      section: 'entry',
      text: (me) => `while (turn != ${me}) ;`,
      guard: (v, me) => v.turn === me,
    },
    CS,
    {
      section: 'exit',
      text: (me) => `turn = ${other(me)};`,
      effect: (_v, me) => ({ set: { turn: other(me) } }),
    },
    REM,
  ],
  'flag-first': [
    {
      section: 'entry',
      text: (me) => `flag[${me}] = true;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 1 } }),
    },
    {
      section: 'entry',
      text: (me) => `while (flag[${other(me)}]) ;`,
      guard: (v, me) => v[flag(other(me))] === 0,
    },
    CS,
    {
      section: 'exit',
      text: (me) => `flag[${me}] = false;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 0 } }),
    },
    REM,
  ],
  'check-first': [
    {
      section: 'entry',
      text: (me) => `while (flag[${other(me)}]) ;`,
      guard: (v, me) => v[flag(other(me))] === 0,
    },
    {
      section: 'entry',
      text: (me) => `flag[${me}] = true;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 1 } }),
    },
    CS,
    {
      section: 'exit',
      text: (me) => `flag[${me}] = false;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 0 } }),
    },
    REM,
  ],
  peterson: [
    {
      section: 'entry',
      text: (me) => `flag[${me}] = true;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 1 } }),
    },
    {
      section: 'entry',
      text: (me) => `turn = ${other(me)};`,
      effect: (_v, me) => ({ set: { turn: other(me) } }),
    },
    {
      section: 'entry',
      text: (me) => `while (flag[${other(me)}] && turn == ${other(me)}) ;`,
      guard: (v, me) => !(v[flag(other(me))] === 1 && v.turn === other(me)),
    },
    CS,
    {
      section: 'exit',
      text: (me) => `flag[${me}] = false;`,
      effect: (_v, me) => ({ set: { [flag(me)]: 0 } }),
    },
    REM,
  ],
  bakery: bakeryBody(true),
  'bakery-broken': bakeryBody(false),
};

/** Shared variables displayed for each algorithm. */
export const SHARED_VARS: Record<Algo, readonly string[]> = {
  turn: ['turn'],
  'flag-first': ['flag0', 'flag1'],
  'check-first': ['flag0', 'flag1'],
  peterson: ['flag0', 'flag1', 'turn'],
  bakery: ['choosing0', 'choosing1', 'number0', 'number1'],
  'bakery-broken': ['number0', 'number1'],
};

export const INITIAL_VARS: Vars = {
  turn: 0,
  flag0: 0,
  flag1: 0,
  choosing0: 0,
  choosing1: 0,
  number0: 0,
  number1: 0,
};

export interface ProcState {
  pc: number;
  /** Private temporary used by Bakery (`t`). */
  tmp: number;
}

export interface State {
  algo: Algo;
  vars: Vars;
  procs: readonly [ProcState, ProcState];
  /** Who stepped last and whether anything changed. */
  last: ProcId | null;
  /** Both processes have been in the critical section at once (sticky). */
  violated: boolean;
  /** Neither process can make progress: both are spinning on a false condition. */
  stuck: boolean;
  /** Completed critical sections per process. */
  entered: readonly [number, number];
  /**
   * The process that just had to wait although the other one is idle in its remainder section: a
   * progress violation (it can only go on once the idle process runs again). Null otherwise.
   */
  idleBlocked: ProcId | null;
}

export interface Action {
  proc: ProcId;
}

export function csIndex(algo: Algo): number {
  return PROGRAMS[algo].findIndex((i) => i.section === 'cs');
}

export function inCS(state: State, p: ProcId): boolean {
  return state.procs[p].pc === csIndex(state.algo);
}

type Status = 'ready' | 'spin';

function status(state: State, p: ProcId): Status {
  const ins = PROGRAMS[state.algo][state.procs[p].pc]!;
  return ins.guard && !ins.guard(state.vars, p, state.procs[p].tmp) ? 'spin' : 'ready';
}

export function procStatus(state: State, p: ProcId): Status {
  return status(state, p);
}

function stuck(state: State): boolean {
  return status(state, 0) === 'spin' && status(state, 1) === 'spin';
}

export function initialState(algo: Algo): State {
  const s: State = {
    algo,
    vars: INITIAL_VARS,
    procs: [
      { pc: 0, tmp: 0 },
      { pc: 0, tmp: 0 },
    ],
    last: null,
    violated: false,
    stuck: false,
    entered: [0, 0],
    idleBlocked: null,
  };
  return { ...s, stuck: stuck(s) };
}

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks?: readonly string[];
  /** The step changed the system state (false for a spin that stays put). */
  changed: boolean;
}

export function stepProc(state: State, p: ProcId): Transition {
  const prog = PROGRAMS[state.algo];
  const me = state.procs[p];
  const ins = prog[me.pc]!;
  const n = p;
  const marks = [`i${me.pc}`];
  if (status(state, p) === 'spin') {
    const q = other(p);
    const idle = state.procs[q].pc === prog.findIndex((i) => i.section === 'rem');
    return {
      state: { ...state, last: p, idleBlocked: idle ? p : null },
      narration: idle
        ? { key: 'n.spinIdle', params: { n, m: q, code: ins.text(p) } }
        : { key: 'n.spin', params: { n, code: ins.text(p) } },
      marks,
      changed: false,
    };
  }
  let vars = state.vars;
  let tmp = me.tmp;
  let narration: Transition['narration'];
  // the write made by this step, if any: still named when the step also enters the critical section
  let wrote: { name: string; v: string } | null = null;
  let entered = state.entered;
  if (ins.section === 'cs') {
    narration = { key: 'n.leaveCs', params: { n } };
    entered =
      p === 0 ? [state.entered[0] + 1, state.entered[1]] : [state.entered[0], state.entered[1] + 1];
  } else if (ins.section === 'rem') {
    narration = { key: 'n.rem', params: { n } };
  } else if (ins.guard) {
    narration = { key: 'n.pass', params: { n, code: ins.text(p) } };
  } else {
    const eff = ins.effect!(state.vars, p, me.tmp);
    if (eff.set) {
      vars = { ...vars, ...eff.set };
      const [k, v] = Object.entries(eff.set)[0]!;
      wrote = { name: varLabel(k), v: varText(k, v) };
      narration = { key: 'n.set', params: { n, ...wrote } };
    } else {
      tmp = eff.tmp ?? tmp;
      narration = { key: 'n.read', params: { n, v: tmp } };
    }
  }
  const nextPc = me.pc + 1 >= prog.length ? 0 : me.pc + 1;
  const procs: [ProcState, ProcState] = [state.procs[0], state.procs[1]];
  procs[p] = { pc: nextPc, tmp };
  const cs = csIndex(state.algo);
  const intoCs = nextPc === cs && ins.section !== 'cs';
  if (intoCs)
    narration = wrote
      ? { key: 'n.setEnterCs', params: { n, ...wrote } }
      : { key: 'n.enterCs', params: { n, code: ins.text(p) } };
  const next: State = {
    ...state,
    vars,
    procs,
    last: p,
    entered,
    stuck: false,
    idleBlocked: null,
  };
  const both = next.procs[0].pc === cs && next.procs[1].pc === cs;
  next.violated = state.violated || both;
  next.stuck = stuck(next);
  if (both && !state.violated)
    narration = wrote
      ? { key: 'n.setViolation', params: { n, ...wrote } }
      : { key: 'n.violation', params: { n } };
  return { state: next, narration, marks, changed: true };
}

export function simulate(actions: readonly Action[], algo: Algo): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(algo), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => stepProc(state, action.proc),
  );
}

/* ---------- exhaustive verification ---------- */

export interface Counterexample {
  /** Interleaving that reaches the problem (a stuck process spins at the end if relevant). */
  actions: ProcId[];
}

export interface Verdict {
  mutualExclusion: Counterexample | null;
  deadlock: Counterexample | null;
  progress: Counterexample | null;
  states: number;
  /**
   * Bakery tickets can grow without bound while the processes keep overlapping; the search does
   * not follow states with a ticket above this value (a bounded check). Null when not applicable.
   */
  ticketBound: number | null;
  /** The state space was larger than LIMITS.maxStates; results are only valid for what was explored. */
  truncated: boolean;
}

const keyOf = (s: State) =>
  `${s.procs[0].pc},${s.procs[0].tmp},${s.procs[1].pc},${s.procs[1].tmp}|${Object.values(s.vars).join(',')}`;

/**
 * Breadth-first search over all interleavings. Checks
 *  - mutual exclusion: a state with both processes in the critical section,
 *  - deadlock: a state where both processes only spin,
 *  - progress: from a state where one process stays in its remainder section forever, the other
 *    process running alone must still be able to enter the critical section.
 * (Bounded waiting needs a fairness argument and is discussed in the lesson text instead.)
 */
export function verify(algo: Algo): Verdict {
  const prog = PROGRAMS[algo];
  const cs = csIndex(algo);
  const remIdx = prog.findIndex((i) => i.section === 'rem');
  const start = initialState(algo);
  interface Seen {
    parent: string | null;
    via: ProcId | null;
    state: State;
  }
  const seen = new Map<string, Seen>();
  seen.set(keyOf(start), { parent: null, via: null, state: start });
  const queue: string[] = [keyOf(start)];
  const verdict: Verdict = {
    mutualExclusion: null,
    deadlock: null,
    progress: null,
    states: 0,
    ticketBound: SHARED_VARS[algo].includes('number0') ? LIMITS.maxTicket : null,
    truncated: false,
  };
  const pathTo = (k: string): ProcId[] => {
    const out: ProcId[] = [];
    for (let cur: string | null = k; cur;) {
      const e: Seen = seen.get(cur)!;
      if (e.via !== null) out.push(e.via);
      cur = e.parent;
    }
    return out.reverse();
  };
  for (let head = 0; head < queue.length; head++) {
    const k = queue[head]!;
    const s = seen.get(k)!.state;
    if (!verdict.mutualExclusion && s.procs[0].pc === cs && s.procs[1].pc === cs) {
      verdict.mutualExclusion = { actions: pathTo(k) };
    }
    if (!verdict.deadlock && s.stuck) {
      verdict.deadlock = { actions: [...pathTo(k), 0, 1, 0, 1] };
    }
    if (!verdict.progress) {
      for (const p of [0, 1] as const) {
        const q = other(p);
        if (s.procs[q].pc === remIdx && s.procs[p].pc < cs) {
          // Run p alone: it must reach the critical section in a bounded number of own steps.
          let cur = s;
          let reached = false;
          for (let i = 0; i < prog.length * 3; i++) {
            if (cur.procs[p].pc >= cs) {
              reached = true;
              break;
            }
            cur = stepProc(cur, p).state;
          }
          if (!reached) {
            verdict.progress = { actions: [...pathTo(k), p, p, p] };
            break;
          }
        }
      }
    }
    for (const p of [0, 1] as const) {
      const t = stepProc(s, p);
      if (!t.changed) continue;
      const nk = keyOf(t.state);
      if (seen.has(nk)) continue;
      if (
        verdict.ticketBound !== null &&
        (t.state.vars.number0! > verdict.ticketBound || t.state.vars.number1! > verdict.ticketBound)
      )
        continue;
      if (seen.size >= LIMITS.maxStates) {
        verdict.truncated = true;
        continue;
      }
      seen.set(nk, { parent: k, via: p, state: t.state });
      queue.push(nk);
    }
  }
  // A reachable deadlock also means the decision "who goes next" is postponed forever.
  if (!verdict.progress && verdict.deadlock) verdict.progress = verdict.deadlock;
  verdict.states = seen.size;
  return verdict;
}
