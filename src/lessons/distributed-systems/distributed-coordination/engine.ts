import type { Narration, Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Algo = 'central' | 'ricart' | 'token' | 'bully';
export const ALGOS: Algo[] = ['central', 'ricart', 'token', 'bully'];

export interface Input {
  algo: Algo;
  /** Number of processes P1…Pn. */
  n: number;
}
export const LIMITS = { minN: 3, maxN: 6 } as const;

/** `yielded`: a higher process answered OK, so this one gave up its election and awaits COORDINATOR. */
export type Status = 'idle' | 'waiting' | 'cs' | 'down' | 'leader' | 'electing' | 'yielded';
export interface Msg {
  from: number;
  /** A process number, a list of processes, or 'all' for a broadcast to everyone else. */
  to: number | number[] | 'all';
  /** Protocol message name, shown verbatim (REQUEST, OK, TOKEN …). */
  label: string;
  /** Optional localized explanation shown after the label. */
  noteKey?: StringKey;
  /** How many messages this entry stands for. */
  count: number;
}
export interface State {
  n: number;
  status: Status[];
  /** Central coordinator, token holder or elected leader (1-based), if any. */
  special: number | null;
  /** Messages sent in this step (for display) and in total. */
  msgs: Msg[];
  total: number;
  /** Lamport timestamps of pending requests (Ricart–Agrawala). */
  stamps: (number | null)[];
}

export const normalizeN = (n: number): number =>
  Math.max(LIMITS.minN, Math.min(LIMITS.maxN, Math.round(n) || LIMITS.minN));

/** Messages to let one process enter the critical section, per algorithm (best case for the token ring). */
export function messagesPerEntry(algo: Algo, rawN: number): { best: number; worst: number } | null {
  const n = normalizeN(rawN);
  switch (algo) {
    case 'central':
      return { best: 3, worst: 3 };
    case 'ricart':
      return { best: 2 * (n - 1), worst: 2 * (n - 1) };
    case 'token':
      return { best: 0, worst: n - 1 };
    case 'bully':
      return null;
  }
}

/** Pure and deterministic. */
export function simulate(raw: Input): Trace<State, StringKey> {
  const algo = ALGOS.includes(raw.algo) ? raw.algo : 'central';
  const n = normalizeN(raw.n);
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    n,
    status: Array(n).fill('idle'),
    special: null,
    msgs: [],
    total: 0,
    stamps: Array(n).fill(null),
  };
  const set = (patch: Partial<State>, msgs: Msg[] = []) => {
    const sent = msgs.reduce((a, m) => a + m.count, 0);
    s = { ...s, ...patch, msgs, total: s.total + sent };
  };
  const status = (changes: Record<number, Status>): Status[] =>
    s.status.map((st, i) => changes[i + 1] ?? st);
  const push = (key: StringKey, params: NonNullable<Narration['params']>, marks: string[]) =>
    steps.push({ state: s, narration: { key, params: { ...params, total: s.total, n } }, marks });
  const m = (from: number, to: Msg['to'], label: string, count = 1, noteKey?: StringKey): Msg => ({
    from,
    to,
    label,
    count,
    ...(noteKey ? { noteKey } : {}),
  });

  if (algo === 'central') {
    set({ special: 1 });
    push('central.init', {}, ['c-init']);
    set({ status: status({ 3: 'waiting' }) }, [m(3, 1, 'REQUEST')]);
    push('central.request', { p: 3 }, ['c-request']);
    set({ status: status({ 3: 'cs' }) }, [m(1, 3, 'GRANT')]);
    push('central.grant', { p: 3 }, ['c-grant']);
    set({ status: status({ 2: 'waiting' }) }, [m(2, 1, 'REQUEST')]);
    push('central.queue', { p: 2, holder: 3 }, ['c-queue']);
    set({ status: status({ 3: 'idle' }) }, [m(3, 1, 'RELEASE')]);
    push('central.release', { p: 3 }, ['c-release']);
    set({ status: status({ 2: 'cs' }) }, [m(1, 2, 'GRANT')]);
    push('central.grant', { p: 2 }, ['c-grant']);
    set({ status: status({ 2: 'idle' }) }, [m(2, 1, 'RELEASE')]);
    push('central.done', {}, ['c-release']);
    return steps;
  }

  if (algo === 'ricart') {
    push('ra.init', {}, ['ra-init']);
    const stamps = [...s.stamps];
    stamps[1] = 3;
    stamps[2] = 5;
    set({ status: status({ 2: 'waiting', 3: 'waiting' }), stamps }, [
      m(2, 'all', 'REQUEST(ts=3)', n - 1),
      m(3, 'all', 'REQUEST(ts=5)', n - 1),
    ]);
    push('ra.request', { cnt: 2 * (n - 1) }, ['ra-request']);
    // Every process other than P2 and P3 is idle and answers OK to both requesters itself.
    const idleIds = Array.from({ length: n }, (_, i) => i + 1).filter((p) => p !== 2 && p !== 3);
    set({}, [...idleIds.map((p) => m(p, [2, 3], 'OK', 2)), m(3, 2, 'OK', 1, 'note.smaller')]);
    push(
      idleIds.length === 1 ? 'ra.replyOne' : 'ra.reply',
      { idle: idleIds.length, who: idleIds.map((p) => `P${p}`), lower: 2, higher: 3 },
      ['ra-reply', 'ra-defer'], // P2 defers its reply to P3
    );
    set({ status: status({ 2: 'cs' }) });
    push('ra.enter', { p: 2, need: n - 1 }, ['ra-enter']);
    set({ status: status({ 2: 'idle' }), stamps: s.stamps.map((v, i) => (i === 1 ? null : v)) }, [
      m(2, 3, 'OK', 1, 'note.deferred'),
    ]);
    push('ra.exit', { p: 2 }, ['ra-exit']);
    set({ status: status({ 3: 'cs' }) });
    push('ra.enter', { p: 3, need: n - 1 }, ['ra-enter']);
    set({ status: status({ 3: 'idle' }), stamps: Array(n).fill(null) });
    push('ra.done', { per: 2 * (n - 1) }, []); // a summary: P3 has no deferred OK to send
    return steps;
  }

  if (algo === 'token') {
    set({ special: 1, status: status({ 2: 'waiting', 3: 'waiting' }) });
    push('token.init', {}, ['t-init']);
    set({ special: 2 }, [m(1, 2, 'TOKEN')]);
    push('token.idle', { from: 1, to: 2 }, ['t-pass']);
    set({ status: status({ 2: 'cs' }) });
    push('token.enter', { p: 2 }, ['t-enter']);
    set({ special: 3, status: status({ 2: 'idle' }) }, [m(2, 3, 'TOKEN')]);
    push('token.pass', { from: 2, to: 3 }, ['t-pass']);
    set({ status: status({ 3: 'cs' }) });
    push('token.enter', { p: 3 }, ['t-enter']);
    // Nobody else is waiting: in this variant the token stays put instead of circulating.
    set({ status: status({ 3: 'idle' }) });
    push('token.done', { worst: n - 1 }, []); // a summary: P3 keeps the token, no line runs
    return steps;
  }

  // bully: the coordinator P_n has crashed; P2 notices and starts an election.
  set({ status: status({ [n]: 'down' }), special: n });
  push('bully.init', { crashed: n }, ['b-init']);
  const started: number[] = [2];
  const done = new Set<number>();
  let winner = 0;
  for (let i = 0; i < started.length; i++) {
    const p = started[i]!;
    if (done.has(p)) continue;
    done.add(p);
    const higher = Array.from({ length: n - p }, (_, k) => p + 1 + k);
    const alive = higher.filter((q) => s.status[q - 1] !== 'down');
    const out: Msg[] = [m(p, higher, 'ELECTION', higher.length)];
    for (const q of alive) out.push(m(q, p, 'OK', 1));
    // whoever already got an OK has given up its own election and waits for the result
    set(
      {
        status: s.status.map((st, k) =>
          k + 1 === p ? 'electing' : st === 'electing' ? 'yielded' : st,
        ),
      },
      higher.length ? out : [],
    );
    push(
      // one OK is a separate sentence: `.one` would follow n (the process count), not the OKs
      alive.length > 1
        ? 'bully.election'
        : alive.length === 1
          ? 'bully.electionOne'
          : higher.length === 1
            ? 'bully.noanswerOne'
            : 'bully.noanswer',
      {
        p,
        to: higher.length ? higher.map((q) => `P${q}`) : '–',
        ok: alive.length ? alive.map((q) => `P${q}`) : '–',
        cnt: higher.length,
      },
      alive.length ? ['b-election', 'b-takeover'] : ['b-election', 'b-win'],
    );
    if (alive.length === 0) {
      winner = p;
      break;
    }
    for (const q of alive) if (!started.includes(q)) started.push(q);
    started.sort((a, b) => a - b);
    i = started.indexOf(p); // continue with the next higher process that was told to start
  }
  const lower = Array.from({ length: winner - 1 }, (_, k) => k + 1);
  set(
    {
      status: s.status.map((st, i) => (st === 'down' ? st : i + 1 === winner ? 'leader' : 'idle')),
      special: winner,
    },
    // only the lower-numbered processes are told, not everyone
    lower.length ? [m(winner, lower, 'COORDINATOR', lower.length)] : [],
  );
  push(lower.length === 1 ? 'bully.coordOne' : 'bully.coord', { p: winner, cnt: lower.length }, [
    'b-coord',
  ]);
  set({}, []); // the summary step sends nothing new
  push('bully.done', { p: winner }, []);
  return steps;
}
