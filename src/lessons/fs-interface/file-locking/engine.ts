import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export type LockKind = 'shared' | 'exclusive';
export type Mode = 'advisory' | 'mandatory';
export const PROCS = ['A', 'B', 'C'] as const;

export type Action =
  | { kind: 'lock'; proc: number; lock: LockKind }
  | { kind: 'unlock'; proc: number }
  | { kind: 'read'; proc: number }
  | { kind: 'write'; proc: number };

export interface Held {
  proc: number;
  lock: LockKind;
}
export interface State {
  mode: Mode;
  holders: Held[];
  /** FIFO queue of blocked lock requests. */
  waiters: Held[];
  /** True once a write overlapped another process’s lock (only possible in advisory mode). */
  torn: boolean;
  /** Last access result for highlighting: proc index or null. */
  last: number | null;
}

export const LIMITS = { maxActions: 40 } as const;

const compatible = (holders: Held[], lock: LockKind) =>
  lock === 'shared' ? holders.every((h) => h.lock === 'shared') : holders.length === 0;

type P = Params;
type R = { state: State; key: StringKey; params?: P; marks: string[] };

/** Grant queued requests in FIFO order while each is compatible with the current holders. */
function grantWaiters(s: State): { state: State; granted: string[] } {
  const holders = [...s.holders];
  const waiters = [...s.waiters];
  const granted: string[] = [];
  while (waiters.length && compatible(holders, waiters[0]!.lock)) {
    const w = waiters.shift()!;
    holders.push(w);
    granted.push(PROCS[w.proc]!);
  }
  return { state: { ...s, holders, waiters }, granted };
}

function apply(s: State, a: Action): R {
  const name = PROCS[a.proc] ?? '?';
  const p: P = { p: name };
  // a refused request reads or writes nothing: drop the previous access highlight
  const noop = (key: StringKey, params: P = p): R => ({
    state: s.last === null ? s : { ...s, last: null },
    key,
    params,
    marks: [],
  });
  if (!PROCS[a.proc]) return noop('step.badproc');
  if (s.waiters.some((w) => w.proc === a.proc)) return noop('step.blocked');
  const mine = s.holders.find((h) => h.proc === a.proc);
  const others = s.holders.filter((h) => h.proc !== a.proc);

  if (a.kind === 'lock') {
    const mark = a.lock === 'shared' ? 'lock-sh' : 'lock-ex';
    const x = a.lock === 'exclusive';
    if (mine?.lock === a.lock) return noop(x ? 'step.alreadyX' : 'step.alreadyS');
    // Converting drops the old lock first: flock(2) does not promise atomic conversion.
    const rest = { ...s, holders: others };
    if (compatible(others, a.lock)) {
      const held = { ...rest, holders: [...others, { proc: a.proc, lock: a.lock }], last: null };
      // A downgrade (exclusive → shared) can let queued shared requests in right away.
      const g = mine ? grantWaiters(held) : { state: held, granted: [] };
      return g.granted.length
        ? {
            state: g.state,
            key: 'step.convertSGrant',
            params: { p: name, who: g.granted },
            // one flock(fd, LOCK_SH) call: no LOCK_UN runs (Fix16 L-U20-V-01)
            marks: [mark],
          }
        : {
            state: held,
            key: mine ? (x ? 'step.convertX' : 'step.convertS') : x ? 'step.grantX' : 'step.grantS',
            params: p,
            marks: [mark],
          };
    }
    // Dropping the old lock never unblocks anyone here: a conversion has to wait only when an S
    // holder wants X while other S holders remain, and then the queue head is an X request (S
    // requests queue only behind an X holder, and are granted as soon as it leaves).
    const queued = { ...rest, waiters: [...s.waiters, { proc: a.proc, lock: a.lock }], last: null };
    return {
      state: queued,
      key: mine ? 'step.convertWaitX' : x ? 'step.waitX' : 'step.waitS',
      params: p,
      marks: [mark],
    };
  }

  if (a.kind === 'unlock') {
    if (!mine) return noop('step.notHeld');
    const g = grantWaiters({ ...s, holders: others, last: null });
    return g.granted.length
      ? {
          state: g.state,
          key: 'step.unlockGrant',
          params: { p: name, who: g.granted },
          marks: ['unlock'],
        }
      : { state: g.state, key: 'step.unlock', params: p, marks: ['unlock'] };
  }

  const writing = a.kind === 'write';
  const mark = writing ? 'write' : 'read';
  const blockers = writing ? others : others.filter((h) => h.lock === 'exclusive');
  if (blockers.length === 0) {
    return {
      state: { ...s, last: a.proc },
      // after an unprotected write the file stays torn: a later read is not blocked, but not consistent
      key: writing ? 'step.write' : s.torn ? 'step.readTorn' : 'step.read',
      params: p,
      marks: [mark],
    };
  }
  const who = blockers.map((h) => PROCS[h.proc]!);
  if (s.mode === 'mandatory') {
    return {
      state: { ...s, last: null },
      key: writing ? 'step.writeDenied' : 'step.readDenied',
      params: { p: name, who },
      marks: [mark],
    };
  }
  // Advisory: the kernel does not look at locks for plain read/write.
  return {
    state: { ...s, torn: s.torn || writing, last: a.proc },
    key: writing ? 'step.writeIgnored' : 'step.readIgnored',
    params: { p: name, who },
    marks: [mark],
  };
}

export function simulate(actions: readonly Action[], mode: Mode): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    {
      state: { mode, holders: [], waiters: [], torn: false, last: null },
      narration: { key: mode === 'advisory' ? 'step.initAdv' : 'step.initMand' },
      marks: ['init'],
    },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

export function statusOf(s: State, proc: number): 'idle' | LockKind | 'waiting' {
  if (s.waiters.some((w) => w.proc === proc)) return 'waiting';
  return s.holders.find((h) => h.proc === proc)?.lock ?? 'idle';
}
