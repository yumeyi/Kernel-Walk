import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Addressing = 'direct' | 'indirect';
export type Capacity = 0 | 2 | 'unbounded';
export interface Config {
  addressing: Addressing;
  blockingSend: boolean;
  blockingReceive: boolean;
  capacity: Capacity;
}
export type Receiver = 'Q' | 'R';
export type Action = { kind: 'send' } | { kind: 'receive'; who: Receiver };

export interface State {
  cfg: Config;
  /** Messages waiting in the link / mailbox. */
  queue: number[];
  /** Message held by a blocked sender (it has not been accepted yet). */
  blockedSend: number | null;
  /** Receivers blocked in receive(). */
  blockedRecv: Receiver[];
  next: number;
  delivered: { to: Receiver; msg: number }[];
  /** Messages the sender gave up on (non-blocking send to a full link). */
  dropped: number[];
  /** Number of receive() calls that returned “no message”. */
  empties: number;
  last: 'P' | Receiver | null;
}

export const LIMITS = { maxActions: 40, unboundedDisplay: 12 } as const;

export const initialState = (cfg: Config): State => ({
  cfg,
  queue: [],
  blockedSend: null,
  blockedRecv: [],
  next: 1,
  delivered: [],
  dropped: [],
  empties: 0,
  last: null,
});

export const capacityOf = (c: Capacity) => (c === 'unbounded' ? Infinity : c);

type Result = {
  state: State;
  key: StringKey;
  params: Record<string, string | number>;
  marks: string[];
};

function apply(s: State, a: Action): Result {
  const { cfg } = s;
  const cap = capacityOf(cfg.capacity);
  const dest = cfg.addressing === 'direct' ? 'Q' : 'MB';
  // The C listing has a blocking and an O_NONBLOCK version of each call.
  const sendMark = cfg.blockingSend ? 'send' : 'send-nb';
  const recvMark = cfg.blockingReceive ? 'receive' : 'receive-nb';

  if (a.kind === 'send') {
    // a blocked process cannot make another call: nothing runs, nothing is highlighted
    if (s.blockedSend !== null)
      return {
        state: { ...s, last: null },
        key: 'no.senderBlocked',
        params: { m: s.blockedSend },
        marks: [],
      };
    const m = s.next;
    // A receiver is already waiting: hand the message over directly.
    const waiting =
      cfg.addressing === 'direct' ? s.blockedRecv.filter((r) => r === 'Q') : s.blockedRecv;
    if (waiting.length > 0) {
      const to = waiting[0]!;
      return {
        state: {
          ...s,
          next: m + 1,
          blockedRecv: s.blockedRecv.filter((r) => r !== to),
          delivered: [...s.delivered, { to, msg: m }],
          last: 'P',
        },
        key: 'ok.sendWaiting',
        params: { m, to, dest },
        marks: [sendMark],
      };
    }
    if (s.queue.length < cap) {
      return {
        state: { ...s, next: m + 1, queue: [...s.queue, m], last: 'P' },
        key: 'ok.sendQueued',
        params: { m, dest, n: s.queue.length + 1 },
        marks: [sendMark],
      };
    }
    // Nowhere to put it: capacity zero (rendezvous) or the buffer is full.
    if (cfg.blockingSend)
      return {
        state: { ...s, next: m + 1, blockedSend: m, last: 'P' },
        // a rendezvous only when receive blocks too (the lesson's definition, Fix16 L-U04-03)
        key:
          cap === 0
            ? cfg.blockingReceive
              ? 'blk.sendRendezvous'
              : 'blk.sendNoBuffer'
            : 'blk.sendFull',
        params: { m, dest, cap },
        marks: [sendMark],
      };
    return {
      state: { ...s, next: m + 1, dropped: [...s.dropped, m], last: 'P' },
      key: 'no.sendFail',
      params: { m, cap },
      marks: [sendMark],
    };
  }

  const who = a.who;
  if (cfg.addressing === 'direct' && who === 'R')
    return { state: { ...s, last: null }, key: 'no.notAddressed', params: {}, marks: [] };
  if (s.blockedRecv.includes(who))
    return {
      state: { ...s, last: null },
      key: 'no.receiverBlocked',
      params: { who },
      marks: [],
    };
  if (s.queue.length > 0) {
    const [m, ...rest] = s.queue;
    // A blocked sender can now put its message into the freed slot.
    let queue = rest;
    let blockedSend = s.blockedSend;
    let extra = 0;
    if (blockedSend !== null && queue.length < cap) {
      queue = [...queue, blockedSend];
      extra = blockedSend;
      blockedSend = null;
    }
    return {
      state: {
        ...s,
        queue,
        blockedSend,
        delivered: [...s.delivered, { to: who, msg: m! }],
        last: who,
      },
      key: extra ? 'ok.recvQueuedUnblock' : 'ok.recvQueued',
      params: { m: m!, who, extra },
      marks: [recvMark],
    };
  }
  if (s.blockedSend !== null) {
    // Take the message straight from the blocked sender (a rendezvous when receive blocks too).
    const m = s.blockedSend;
    return {
      state: {
        ...s,
        blockedSend: null,
        delivered: [...s.delivered, { to: who, msg: m }],
        last: who,
      },
      key: cfg.blockingReceive ? 'ok.recvRendezvous' : 'ok.recvFromBlocked',
      params: { m, who },
      marks: [recvMark],
    };
  }
  if (cfg.blockingReceive)
    return {
      state: { ...s, blockedRecv: [...s.blockedRecv, who], last: who },
      key: 'blk.recv',
      params: { who },
      marks: [recvMark],
    };
  return {
    state: { ...s, empties: s.empties + 1, last: who },
    key: 'no.recvEmpty',
    params: { who },
    marks: [recvMark],
  };
}

export function simulate(actions: readonly Action[], cfg: Config): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(cfg), narration: { key: 'step.init', params: {} }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

/** Messages in flight (queued or held by a blocked sender). */
export const inFlight = (s: State) => s.queue.length + (s.blockedSend === null ? 0 : 1);

/** True when the configuration has no exact POSIX mq equivalent (the listing is then a sketch). */
export const isSketch = (cfg: Config) => cfg.addressing === 'direct' || cfg.capacity !== 2;
