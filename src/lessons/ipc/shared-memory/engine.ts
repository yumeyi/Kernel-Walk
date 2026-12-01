import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'inout' | 'count';
export const MODES: Mode[] = ['inout', 'count'];
export type Action = { kind: 'produce' | 'consume' };

export interface State {
  mode: Mode;
  size: number;
  slots: (number | null)[];
  /** Next free slot (producer) and next full slot (consumer). */
  in: number;
  out: number;
  /** Items in the buffer: only tracked (and shared) in count mode. */
  count: number;
  /** Next item number to produce. */
  next: number;
  /** Items consumed so far, in order. */
  consumed: number[];
  /** Slot touched by the last action. */
  touched: number | null;
}

export const LIMITS = { maxActions: 60, minSize: 3, maxSize: 10 } as const;

export const normalizeSize = (n: number) =>
  Math.min(LIMITS.maxSize, Math.max(LIMITS.minSize, Number.isFinite(n) ? Math.round(n) : 5));

export const initialState = (mode: Mode, size: number): State => {
  const b = normalizeSize(size);
  return {
    mode,
    size: b,
    slots: Array<number | null>(b).fill(null),
    in: 0,
    out: 0,
    count: 0,
    next: 1,
    consumed: [],
    touched: null,
  };
};

/** The textbook full test for the in/out scheme: one slot is always kept empty. */
export const isFull = (s: State) =>
  s.mode === 'inout' ? (s.in + 1) % s.size === s.out : s.count === s.size;
export const isEmpty = (s: State) => (s.mode === 'inout' ? s.in === s.out : s.count === 0);
export const capacity = (mode: Mode, size: number) => (mode === 'inout' ? size - 1 : size);
export const items = (s: State) => s.slots.filter((x) => x !== null).length;

function apply(
  s: State,
  a: Action,
): { state: State; key: StringKey; params: Record<string, string | number>; marks: string[] } {
  if (a.kind === 'produce') {
    if (isFull(s)) {
      return {
        state: { ...s, touched: null },
        key: s.mode === 'inout' ? 'no.fullInOut' : 'no.fullCount',
        params: { b: s.size, cap: capacity(s.mode, s.size) },
        marks: [s.mode === 'inout' ? 'full' : 'full-count'],
      };
    }
    const slots = [...s.slots];
    slots[s.in] = s.next;
    return {
      state: {
        ...s,
        slots,
        in: (s.in + 1) % s.size,
        count: s.count + 1,
        next: s.next + 1,
        touched: s.in,
      },
      key: 'ok.produce',
      params: { item: s.next, slot: s.in, in: (s.in + 1) % s.size },
      marks: [s.mode === 'inout' ? 'produce' : 'produce-count'],
    };
  }
  if (isEmpty(s))
    return {
      state: { ...s, touched: null },
      key: s.mode === 'inout' ? 'no.empty' : 'no.emptyCount',
      params: {},
      marks: [s.mode === 'inout' ? 'empty' : 'empty-count'],
    };
  const item = s.slots[s.out]!;
  const slots = [...s.slots];
  slots[s.out] = null;
  return {
    state: {
      ...s,
      slots,
      out: (s.out + 1) % s.size,
      count: s.count - 1,
      consumed: [...s.consumed, item],
      touched: s.out,
    },
    key: 'ok.consume',
    params: { item, slot: s.out, out: (s.out + 1) % s.size },
    marks: [s.mode === 'inout' ? 'consume' : 'consume-count'],
  };
}

export function simulate(
  actions: readonly Action[],
  mode: Mode,
  size: number,
): Trace<State, StringKey> {
  const b = normalizeSize(size);
  return buildActionTrace<State, Action, StringKey>(
    {
      state: initialState(mode, b),
      narration: { key: `init.${mode}` as StringKey, params: { b, cap: capacity(mode, b) } },
      marks: ['init'],
    },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}
