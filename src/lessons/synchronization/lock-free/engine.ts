import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * A lock-free (Treiber) stack on a tiny heap A → B → C with memory reuse.
 *  pop:  do { old = head; if (!old) break; next = old->next; } while (!CAS(&head, old, next));
 *        the popped node is freed afterwards.
 *  push: do { old = head; n->next = old; } while (!CAS(&head, old, n));
 * T1 does one pop. T2 does pop, pop, then pushes A back (the freed node is reused: same address).
 * The CAS compares the head pointer only ('plain') or the pointer together with a version tag that
 * every successful CAS increments ('tagged'), which defeats the ABA problem.
 */

/** How a null pointer is written in narration and on the stage: as the code writes it. */
export const NULL_TEXT = 'NULL';
export const MODES = ['plain', 'tagged'] as const;
export type Mode = (typeof MODES)[number];
export const LIMITS = { maxActions: 60 } as const;
export const NAMES = ['T1', 'T2'] as const;

export type Op =
  | { kind: 'loadHead' }
  | { kind: 'jumpNull'; to: number }
  | { kind: 'loadNext' }
  | { kind: 'casPop'; fail: number }
  | { kind: 'reuse'; node: string }
  | { kind: 'setNext'; node: string }
  | { kind: 'casPush'; node: string; fail: number };

const pop = (base: number): Op[] => [
  { kind: 'loadHead' },
  { kind: 'jumpNull', to: base + 4 },
  { kind: 'loadNext' },
  { kind: 'casPop', fail: base },
];
const push = (base: number, node: string): Op[] => [
  { kind: 'reuse', node },
  { kind: 'loadHead' },
  { kind: 'setNext', node },
  { kind: 'casPush', node, fail: base + 1 },
];

export const PROGRAMS: readonly [readonly Op[], readonly Op[]] = [
  pop(0),
  [...pop(0), ...pop(4), ...push(8, 'A')],
];

export interface Node {
  next: string | null;
  freed: boolean;
}

export interface Head {
  ptr: string | null;
  tag: number;
}

export interface ThreadRegs {
  old: string | null;
  oldTag: number;
  next: string | null;
}

export interface State {
  mode: Mode;
  heap: Readonly<Record<string, Node>>;
  head: Head;
  pc: readonly [number, number];
  regs: readonly [ThreadRegs, ThreadRegs];
  /** The stack reaches a freed node or contains a cycle. */
  corrupt: null | 'dangling' | 'cycle';
  last: 0 | 1 | null;
  /** Number of failed CAS attempts (retries). */
  casFailures: number;
}

export interface Action {
  thread: 0 | 1;
}

const noRegs = (): ThreadRegs => ({ old: null, oldTag: 0, next: null });

export function initialState(mode: Mode): State {
  return {
    mode,
    heap: {
      A: { next: 'B', freed: false },
      B: { next: 'C', freed: false },
      C: { next: null, freed: false },
    },
    head: { ptr: 'A', tag: 0 },
    pc: [0, 0],
    regs: [noRegs(), noRegs()],
    corrupt: null,
    last: null,
    casFailures: 0,
  };
}

export function opAt(state: State, thread: 0 | 1): Op | undefined {
  return PROGRAMS[thread][state.pc[thread]];
}

/** Nodes reachable from the head, in order (stops at a freed node or a repeat). */
export function chain(state: State): string[] {
  const out: string[] = [];
  let cur = state.head.ptr;
  while (cur !== null && !out.includes(cur) && out.length < 10) {
    out.push(cur);
    if (state.heap[cur]?.freed) break;
    cur = state.heap[cur]?.next ?? null;
  }
  return out;
}

function check(state: State): State {
  if (state.corrupt) return state;
  const seen: string[] = [];
  let cur = state.head.ptr;
  while (cur !== null) {
    if (state.heap[cur]?.freed) return { ...state, corrupt: 'dangling' };
    if (seen.includes(cur)) return { ...state, corrupt: 'cycle' };
    seen.push(cur);
    cur = state.heap[cur]?.next ?? null;
    if (seen.length > 10) return { ...state, corrupt: 'cycle' };
  }
  return state;
}

interface Transition {
  state: State;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks: string[];
  changed: boolean;
}

const setPair = <T>(pair: readonly [T, T], i: 0 | 1, v: T): [T, T] =>
  i === 0 ? [v, pair[1]] : [pair[0], v];

export function apply(state: State, action: Action): Transition {
  const t = action.thread;
  const who = NAMES[t];
  const op = opAt(state, t);
  if (!op) {
    return {
      state: { ...state, last: null },
      narration: { key: 'n.done', params: { who } },
      marks: [],
      changed: false,
    };
  }
  const mark = `t${t + 1}-${state.pc[t]}`;
  const regs = state.regs[t];
  const go = (pc: number, over: Partial<State> = {}, r: ThreadRegs = regs): State => ({
    ...state,
    pc: setPair(state.pc, t, pc),
    regs: setPair(state.regs, t, r),
    last: t,
    ...over,
  });
  const next = state.pc[t] + 1;
  switch (op.kind) {
    case 'loadHead':
      return {
        state: go(next, {}, { ...regs, old: state.head.ptr, oldTag: state.head.tag }),
        narration: {
          key: state.mode === 'plain' ? 'n.loadHeadPlain' : 'n.loadHead',
          params: { who, old: state.head.ptr ?? NULL_TEXT, tag: state.head.tag },
        },
        marks: [mark],
        changed: true,
      };
    case 'jumpNull': {
      const isNull = regs.old === null;
      return {
        state: go(isNull ? op.to : next),
        narration: { key: isNull ? 'n.empty' : 'n.notEmpty', params: { who } },
        marks: [mark],
        changed: true,
      };
    }
    case 'loadNext': {
      const nx = state.heap[regs.old!]?.next ?? null;
      const stale = state.heap[regs.old!]?.freed === true;
      return {
        state: go(next, {}, { ...regs, next: nx }),
        narration: {
          key: stale ? 'n.loadNextFreed' : 'n.loadNext',
          params: { who, old: regs.old ?? NULL_TEXT, next: nx ?? NULL_TEXT },
        },
        marks: [mark],
        changed: true,
      };
    }
    case 'casPop': {
      const match =
        state.head.ptr === regs.old && (state.mode === 'plain' || state.head.tag === regs.oldTag);
      if (!match) {
        return {
          state: go(op.fail, { casFailures: state.casFailures + 1 }),
          narration: {
            key: state.mode === 'plain' ? 'n.casFailPlain' : 'n.casFail',
            params: {
              who,
              old: regs.old ?? NULL_TEXT,
              head: state.head.ptr ?? NULL_TEXT,
              tag: state.head.tag,
              oldTag: regs.oldTag,
            },
          },
          marks: [mark],
          changed: true,
        };
      }
      const popped = regs.old!;
      const aba = state.mode === 'plain' && state.head.tag !== regs.oldTag;
      // Harmless ABA: the stack changed in between, but this thread read old->next after the
      // change, so the value it installs is still the right one.
      const benign = aba && state.heap[popped]?.next === regs.next;
      return {
        state: go(next, {
          head: { ptr: regs.next, tag: state.head.tag + 1 },
          heap: { ...state.heap, [popped]: { ...state.heap[popped]!, freed: true } },
        }),
        narration: {
          key: benign ? 'n.casAbaBenign' : aba ? 'n.casAba' : 'n.casOk',
          params: { who, old: popped, next: regs.next ?? NULL_TEXT },
        },
        marks: [mark],
        changed: true,
      };
    }
    case 'reuse':
      return {
        state: go(next, {
          heap: { ...state.heap, [op.node]: { ...state.heap[op.node]!, freed: false } },
        }),
        narration: { key: 'n.reuse', params: { who, node: op.node } },
        marks: [mark],
        changed: true,
      };
    case 'setNext':
      return {
        state: go(next, {
          heap: { ...state.heap, [op.node]: { ...state.heap[op.node]!, next: regs.old } },
        }),
        narration: {
          key: 'n.setNext',
          params: { who, node: op.node, next: regs.old ?? NULL_TEXT },
        },
        marks: [mark],
        changed: true,
      };
    case 'casPush': {
      const match =
        state.head.ptr === regs.old && (state.mode === 'plain' || state.head.tag === regs.oldTag);
      if (!match) {
        return {
          state: go(op.fail, { casFailures: state.casFailures + 1 }),
          narration: {
            key: state.mode === 'plain' ? 'n.casFailPlain' : 'n.casFail',
            params: {
              who,
              old: regs.old ?? NULL_TEXT,
              head: state.head.ptr ?? NULL_TEXT,
              tag: state.head.tag,
              oldTag: regs.oldTag,
            },
          },
          marks: [mark],
          changed: true,
        };
      }
      return {
        state: go(next, { head: { ptr: op.node, tag: state.head.tag + 1 } }),
        narration: { key: 'n.pushOk', params: { who, node: op.node } },
        marks: [mark],
        changed: true,
      };
    }
  }
}

export function simulate(actions: readonly Action[], mode: Mode): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(mode), narration: { key: 'n.init' }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, a) => {
      const tr = apply(state, a);
      const next = check(tr.state);
      let narration = tr.narration;
      if (next.corrupt && !state.corrupt) {
        // Keep the reason the stale CAS succeeded (ABA) next to its consequence.
        const aba = tr.narration.key === 'n.casAba' || tr.narration.key === 'n.casOk';
        const dangling = next.corrupt === 'dangling';
        narration = aba
          ? {
              key: dangling ? 'n.casAbaDangling' : 'n.casAbaCycle',
              params: tr.narration.params ?? {},
            }
          : { key: dangling ? 'n.corruptDangling' : 'n.corruptCycle', params: {} };
      }
      return { state: next, narration, marks: tr.marks };
    },
  );
}

export interface Exploration {
  states: number;
  corruption: boolean;
  corruptionPath: Action[] | null;
  /** All runs complete with a consistent stack in some schedule. */
  completes: boolean;
  truncated: boolean;
}

export const EXPLORE_CAP = 60000;

export function explore(mode: Mode): Exploration {
  const key = (s: State) => JSON.stringify([s.head, s.heap, s.pc, s.regs, s.corrupt]);
  const start = initialState(mode);
  const parent = new Map<string, { from: string | null; via: Action | null }>();
  parent.set(key(start), { from: null, via: null });
  const queue: State[] = [start];
  const out: Exploration = {
    states: 0,
    corruption: false,
    corruptionPath: null,
    completes: false,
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
    if (s.corrupt && !out.corruption) {
      out.corruption = true;
      out.corruptionPath = pathTo(k);
    }
    if (opAt(s, 0) === undefined && opAt(s, 1) === undefined && !s.corrupt) out.completes = true;
    if (s.corrupt) continue; // do not explore beyond a corrupted structure
    for (const thread of [0, 1] as const) {
      if (opAt(s, thread) === undefined) continue;
      const nxt = check(apply(s, { thread }).state);
      const nk = key(nxt);
      if (parent.has(nk)) continue;
      if (queue.length >= EXPLORE_CAP) {
        out.truncated = true;
        continue;
      }
      parent.set(nk, { from: k, via: { thread } });
      queue.push(nxt);
    }
  }
  out.states = queue.length;
  return out;
}

/** `end` is the program length: a jump past the last op is shown as `goto end`, not a missing label. */
export function opText(op: Op, end = Infinity): string {
  const at = (to: number) => (to >= end ? 'end' : `@${to}`);
  switch (op.kind) {
    case 'loadHead':
      return 'old = head;';
    case 'jumpNull':
      return `if (old == NULL) goto ${at(op.to)};`;
    case 'loadNext':
      return 'next = old->next;';
    case 'casPop':
      return `if (!CAS(&head, old, next)) goto ${at(op.fail)};`;
    case 'reuse':
      return `${op.node.toLowerCase()} = alloc(${op.node});  /* reuses the freed block */`;
    case 'setNext':
      return `${op.node}->next = old;`;
    case 'casPush':
      return `if (!CAS(&head, old, ${op.node})) goto ${at(op.fail)};`;
  }
}
