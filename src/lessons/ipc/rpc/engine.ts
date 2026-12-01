import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Semantics = 'atLeastOnce' | 'atMostOnce';
export const SEMANTICS: Semantics[] = ['atLeastOnce', 'atMostOnce'];
export type OpKind = 'increment' | 'getBalance';
export type Fault = 'none' | 'lostRequest' | 'lostReply';
export const FAULTS: Fault[] = ['none', 'lostRequest', 'lostReply'];

/** One user action: the client issues a call with the given network fault; the client retries once after a timeout. */
export type Action = { op: OpKind; fault: Fault };

export interface State {
  semantics: Semantics;
  /** Server-side counter that `increment` adds 1 to (a non-idempotent operation). */
  counter: number;
  /** Times each request id was actually EXECUTED on the server. */
  executions: Record<number, number>;
  /** Operation kind recorded for each dispatched request id. */
  ops: Record<number, OpKind>;
  /** Replies the server remembers per request id (at-most-once only). */
  replyCache: Record<number, number>;
  /** What the client believes after the call: the returned value, or null if it never got one. */
  clientSees: number | null;
  /** Total network messages sent so far. */
  messages: number;
  nextId: number;
  /** Request id handled in the last action. */
  last: number | null;
}

export const LIMITS = { maxActions: 20 } as const;

export const initialState = (semantics: Semantics): State => ({
  semantics,
  counter: 0,
  executions: {},
  ops: {},
  replyCache: {},
  clientSees: null,
  messages: 0,
  nextId: 1,
  last: null,
});

type Result = {
  state: State;
  key: StringKey;
  params: Record<string, string | number>;
  marks: string[];
};

/** The server receives request `id`: execute it, or (at-most-once) answer from the reply cache. */
function serve(s: State, id: number, op: OpKind): { s: State; reply: number; executed: boolean } {
  if (s.semantics === 'atMostOnce' && id in s.replyCache)
    return { s, reply: s.replyCache[id]!, executed: false };
  const counter = op === 'increment' ? s.counter + 1 : s.counter;
  const reply = counter;
  return {
    s: {
      ...s,
      counter,
      executions: { ...s.executions, [id]: (s.executions[id] ?? 0) + 1 },
      ops: { ...s.ops, [id]: op },
      replyCache: s.semantics === 'atMostOnce' ? { ...s.replyCache, [id]: reply } : s.replyCache,
    },
    reply,
    executed: true,
  };
}

function apply(s: State, a: Action): Result {
  const id = s.nextId;
  const base: State = { ...s, nextId: id + 1, last: id, clientSees: null };
  // The procedure by name, so the narration says which one ran (C names are in code.ts).
  const params: Record<string, string | number> = {
    id,
    before: s.counter,
    op: a.op === 'increment' ? 'increment()' : 'get()',
  };

  if (a.fault === 'lostRequest') {
    // request lost (1 message), timeout, retry reaches the server (2), reply arrives (3)
    const r = serve(base, id, a.op);
    const st: State = { ...r.s, messages: s.messages + 3, clientSees: r.reply };
    return {
      state: st,
      key: 'call.lostRequest',
      params: { ...params, after: st.counter, reply: r.reply },
      marks: ['retry'],
    };
  }
  if (a.fault === 'lostReply') {
    // request (1) executes, reply (2) lost, timeout, retry (3) carries the SAME id, reply (4) arrives
    const r1 = serve(base, id, a.op);
    const r2 = serve(r1.s, id, a.op);
    const st: State = { ...r2.s, messages: s.messages + 4, clientSees: r2.reply };
    const idempotent = isIdempotent(a.op);
    return {
      state: st,
      key: r2.executed
        ? idempotent
          ? 'call.lostReplyRerunIdempotent'
          : 'call.lostReplyRerun'
        : idempotent
          ? 'call.lostReplyCachedIdempotent'
          : 'call.lostReplyCached',
      params: { ...params, after: st.counter, reply: r2.reply },
      marks: ['retry', st.semantics === 'atMostOnce' ? 'server-amo' : 'server-alo'],
    };
  }
  const r = serve(base, id, a.op);
  return {
    state: { ...r.s, messages: s.messages + 2, clientSees: r.reply },
    key: 'call.ok',
    params: { ...params, after: r.s.counter, reply: r.reply },
    marks: [a.op === 'increment' ? 'call' : 'call-get'],
  };
}

export function simulate(
  actions: readonly Action[],
  semantics: Semantics,
): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    {
      state: initialState(semantics),
      narration: { key: `init.${semantics}` as StringKey, params: {} },
      marks: ['init'],
    },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

/** Idempotent operations can be repeated without changing the outcome; increments cannot. */
export const isIdempotent = (op: OpKind) => op === 'getBalance';

/** Number of times any request was executed more than once. */
export const duplicateExecutions = (s: State) =>
  Object.values(s.executions).filter((n) => n > 1).length;

// ---------------------------------------------------------------- marshaling
/** Encode a 32-bit unsigned integer as hex bytes in the given byte order. */
export function encodeInt(value: number, order: 'big' | 'little'): string[] {
  const v = Math.min(0xffffffff, Math.max(0, Math.trunc(Number.isFinite(value) ? value : 0))) >>> 0;
  const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
  if (order === 'little') bytes.reverse();
  return bytes.map((b) => b.toString(16).padStart(2, '0'));
}

/** Decode bytes written in `written` order as if they were in `read` order — the bug when two machines disagree. */
export function decodeInt(bytes: string[], read: 'big' | 'little'): number {
  const arr = bytes.map((h) => parseInt(h, 16));
  if (read === 'little') arr.reverse();
  return ((arr[0]! << 24) | (arr[1]! << 16) | (arr[2]! << 8) | arr[3]!) >>> 0;
}
