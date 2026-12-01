import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export interface Ev {
  id: string;
  /** Process index, 0-based. */
  p: number;
  kind: 'local' | 'send' | 'recv';
  /** Message name: a send creates it, a receive consumes it. */
  msg?: string;
}
export interface Input {
  processes: number;
  /** Events in the order they happen in real time (the clocks themselves never see this order). */
  events: Ev[];
}

export const LIMITS = { maxProcesses: 4, maxEvents: 16 } as const;

export interface Placed extends Ev {
  /** Position in real-time order, for drawing. */
  index: number;
  L: number;
  V: number[];
  /** For a receive: the send event it was matched to. */
  from?: string;
}
export interface State {
  processes: number;
  placed: Placed[];
  clocks: number[];
  vclocks: number[][];
  current: string | null;
  /** Filled by the last step. */
  order: string[] | null;
  concurrentPairs: number | null;
  misleadingPairs: number | null;
}

/** Vector clocks: a → b iff V(a) ≤ V(b) componentwise and V(a) ≠ V(b). */
export function happenedBefore(a: Placed, b: Placed): boolean {
  return a.V.every((x, i) => x <= b.V[i]!) && a.V.some((x, i) => x < b.V[i]!);
}
export const concurrent = (a: Placed, b: Placed): boolean =>
  !happenedBefore(a, b) && !happenedBefore(b, a);

/** Pure and deterministic. Malformed input (unknown process, receive without a matching send) is tolerated. */
export function simulate(raw: Input): Trace<State, StringKey> {
  const n = Math.max(1, Math.min(LIMITS.maxProcesses, Math.round(raw.processes) || 1));
  const events = raw.events
    .slice(0, LIMITS.maxEvents)
    .filter((e) => Number.isInteger(e.p) && e.p >= 0 && e.p < n);
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    processes: n,
    placed: [],
    clocks: Array(n).fill(0),
    vclocks: Array.from({ length: n }, () => Array(n).fill(0)),
    current: null,
    order: null,
    concurrentPairs: null,
    misleadingPairs: null,
  };
  const push = (
    key: StringKey,
    params: Record<string, string | number | readonly (string | number)[]>,
    marks: string[],
  ) => steps.push({ state: s, narration: { key, params }, marks });
  push('step.init', { n }, ['init']);

  const sent = new Map<string, Placed>();
  events.forEach((e, index) => {
    const L = [...s.clocks];
    const V = s.vclocks.map((v) => [...v]);
    let params: Record<string, string | number> = { e: e.id, p: e.p + 1 };
    let key: StringKey;
    let marks: string[];
    let from: string | undefined;
    const m = e.msg !== undefined ? sent.get(e.msg) : undefined;

    if (e.kind === 'recv' && m) {
      const old = L[e.p]!;
      L[e.p] = Math.max(old, m.L) + 1;
      V[e.p] = V[e.p]!.map((x, i) => Math.max(x, m.V[i]!));
      V[e.p]![e.p]! += 1;
      from = m.id;
      key = 'step.recv';
      params = { ...params, old, msgL: m.L, L: L[e.p]!, from: m.id, msg: e.msg! };
      marks = ['recv'];
    } else {
      L[e.p]! += 1;
      V[e.p]![e.p]! += 1;
      params = { ...params, L: L[e.p]!, msg: e.msg ?? '' };
      if (e.kind === 'send') {
        key = 'step.send';
        marks = ['send'];
      } else if (e.kind === 'recv') {
        key = 'step.recvMissing';
        marks = ['local'];
      } else {
        key = 'step.local';
        marks = ['local'];
      }
    }
    const placed: Placed = { ...e, index, L: L[e.p]!, V: [...V[e.p]!], from };
    if (e.kind === 'send' && e.msg !== undefined) sent.set(e.msg, placed);
    s = { ...s, placed: [...s.placed, placed], clocks: L, vclocks: V, current: e.id };
    push(key, params, marks);
  });

  const order = [...s.placed].sort((a, b) => a.L - b.L || a.p - b.p).map((e) => e.id);
  let conc = 0;
  let misleading = 0;
  for (let i = 0; i < s.placed.length; i++)
    for (let j = i + 1; j < s.placed.length; j++) {
      const a = s.placed[i]!;
      const b = s.placed[j]!;
      if (concurrent(a, b)) {
        conc++;
        if (a.L !== b.L) misleading++; // timestamps suggest an order that does not exist
      }
    }
  s = { ...s, current: null, order, concurrentPairs: conc, misleadingPairs: misleading };
  push(
    conc === 0 ? 'step.summaryNone' : 'step.summary',
    // a list (the locale's separator), not joined with →: that arrow means happened-before,
    // and this order also places concurrent events one after another
    { order: [...order], conc, misleading },
    ['order'],
  );
  return steps;
}
