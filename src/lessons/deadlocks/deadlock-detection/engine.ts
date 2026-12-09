import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Deadlock detection for several instances per resource type (n processes, m types).
 *  - Finish[i] starts true when Allocation[i] is all zero (such a process cannot be in a cycle);
 *    Work = Available.
 *  - Repeatedly pick the lowest-numbered unfinished process whose *Request* ≤ Work (an optimistic
 *    assumption: it will not ask for more), let it finish and release its Allocation.
 *  - Whatever is still unfinished at the end is deadlocked. Unlike the Banker's safety check this
 *    uses the current Request matrix, not the declared maximum, and it reports a deadlock that
 *    exists now instead of an unsafe state that might lead to one.
 *  - Recovery: abort all deadlocked processes, or abort one victim at a time (the one holding the
 *    most resource units, lowest index on a tie) and run the detection again.
 */

export const LIMITS = { maxProcesses: 6, maxResources: 4, maxValue: 20 } as const;
export const RESOURCE_NAMES = ['A', 'B', 'C', 'D'] as const;

export const RECOVERY = ['none', 'abortAll', 'abortOne'] as const;
export type Recovery = (typeof RECOVERY)[number];

export interface DetInput {
  allocation: number[][];
  request: number[][];
  available: number[];
}

export type Verdict = 'free' | 'deadlock' | 'recovered';

export interface DetState {
  allocation: number[][];
  request: number[][];
  available: number[];
  /** Work of the current detection run: null outside a run (start, after an abort). */
  work: number[] | null;
  finish: boolean[];
  /** Processes in the order they finished in the current detection run. */
  order: number[];
  candidate: number | null;
  candidateOk: boolean | null;
  /** Deadlocked set found by the last completed detection run. */
  deadlocked: number[];
  aborted: number[];
  verdict: Verdict | null;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(input: DetInput): DetInput {
  const n = clampInt(input.allocation.length, 1, LIMITS.maxProcesses);
  const m = clampInt(input.available.length, 1, LIMITS.maxResources);
  const cell = (row: number[] | undefined, j: number) =>
    clampInt(row?.[j] ?? 0, 0, LIMITS.maxValue);
  const mat = (src: number[][]) =>
    Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => cell(src[i], j)));
  const allocation = mat(input.allocation);
  const available = Array.from({ length: m }, (_, j) => cell(input.available, j));
  // A process cannot wait for more than the system has (Available plus every allocation) minus what
  // it holds itself: such a request could never be met and is not a deadlock (same rule as RAG).
  const total = available.map((a, j) => a + allocation.reduce((s, row) => s + row[j]!, 0));
  const request = mat(input.request).map((row, i) =>
    row.map((x, j) => Math.min(x, total[j]! - allocation[i]![j]!)),
  );
  return { allocation, request, available };
}

const add = (a: readonly number[], b: readonly number[]) => a.map((x, j) => x + b[j]!);
const leq = (a: readonly number[], b: readonly number[]) => a.every((x, j) => x <= b[j]!);
const isZero = (a: readonly number[]) => a.every((x) => x === 0);
// i18n-ok: a resource vector (3, 2, 1) is a tuple, not a list of names
const vec = (a: readonly number[]) => a.join(', ');
const sum = (a: readonly number[]) => a.reduce((s, x) => s + x, 0);
const p = (i: number) => `P${i}`;
const zeros = (m: number) => new Array<number>(m).fill(0);

/** Pure detection (no tracing): processes that finish, in order, and those that stay stuck. */
export function detect(
  allocation: number[][],
  request: number[][],
  available: number[],
): { order: number[]; deadlocked: number[] } {
  const n = allocation.length;
  const finish = allocation.map((row) => isZero(row));
  let work = [...available];
  const order: number[] = [];
  for (;;) {
    const i = finish.findIndex((f, k) => !f && leq(request[k]!, work));
    if (i < 0) break;
    finish[i] = true;
    work = add(work, allocation[i]!);
    order.push(i);
  }
  const deadlocked = Array.from({ length: n }, (_, i) => i).filter((i) => !finish[i]);
  return { order, deadlocked };
}

/** The victim for "abort one at a time": most units held, lowest index on a tie. */
export function pickVictim(allocation: number[][], deadlocked: number[]): number {
  let best = deadlocked[0]!;
  for (const i of deadlocked) if (sum(allocation[i]!) > sum(allocation[best]!)) best = i;
  return best;
}

type K = StringKey;

export function simulate(raw: DetInput, recovery: Recovery = 'none'): Trace<DetState, K> {
  const input = normalize(raw);
  const n = input.allocation.length;
  const m = input.available.length;
  let allocation = input.allocation.map((r) => [...r]);
  let request = input.request.map((r) => [...r]);
  let available = [...input.available];
  let aborted: number[] = [];
  const steps: Step<DetState, K>[] = [];

  const snap = (over: Partial<DetState>): DetState => ({
    allocation,
    request,
    available,
    work: null,
    finish: allocation.map((row) => isZero(row)),
    order: [],
    candidate: null,
    candidateOk: null,
    deadlocked: [],
    aborted,
    verdict: null,
    ...over,
  });
  const push = (
    state: DetState,
    key: K,
    params: Record<string, string | number | readonly string[]> = {},
    marks: string[] = [],
  ) => steps.push({ state, narration: { key, params }, marks });

  /** One traced detection run; returns the deadlocked set and final Work vector. */
  const run = (first: boolean): { stuck: number[]; work: number[] } => {
    const finish = allocation.map((row) => isZero(row));
    let work = [...available];
    const order: number[] = [];
    push(
      snap({ work, finish: [...finish] }),
      first
        ? finish.some(Boolean)
          ? finish.filter(Boolean).length === 1
            ? 'initOne'
            : 'init'
          : 'initNone'
        : finish.filter(Boolean).length === 1
          ? 'init.againOne'
          : 'init.again',
      { work: vec(work), free: finish.filter(Boolean).length },
      ['init'],
    );
    for (;;) {
      let progressed = false;
      for (let i = 0; i < n; i++) {
        if (finish[i]) continue;
        if (leq(request[i]!, work)) {
          const before = work;
          work = add(work, allocation[i]!);
          finish[i] = true;
          order.push(i);
          progressed = true;
          push(
            snap({ work, finish: [...finish], order: [...order], candidate: i, candidateOk: true }),
            'scan.ok',
            {
              n: i,
              req: vec(request[i]!),
              work: vec(before),
              release: vec(allocation[i]!),
              newWork: vec(work),
            },
            ['scan', 'release'],
          );
          break;
        }
        push(
          snap({ work, finish: [...finish], order: [...order], candidate: i, candidateOk: false }),
          'scan.fail',
          { n: i, req: vec(request[i]!), work: vec(work) },
          ['scan'],
        );
      }
      if (!progressed || finish.every(Boolean)) break;
    }
    return {
      stuck: finish.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0),
      work: [...work],
    };
  };

  push(snap({}), 'start', { avail: vec(available) });
  let { stuck, work } = run(true);
  const shownOrder = () => detect(allocation, request, available).order;

  if (stuck.length === 0) {
    push(
      snap({
        work,
        finish: new Array<boolean>(n).fill(true),
        order: shownOrder(),
        verdict: 'free',
      }),
      shownOrder().length > 0 ? 'end.free' : 'end.freeNone',
      { seq: shownOrder().map(p).join(' → ') },
      ['free'],
    );
    return steps;
  }

  const finishedNow = () => allocation.map((_, i) => !stuck.includes(i));
  push(
    snap({
      work,
      deadlocked: stuck,
      finish: finishedNow(),
      order: shownOrder(),
      verdict: 'deadlock',
    }),
    'end.deadlock',
    { set: stuck.map(p) },
    ['deadlock'],
  );

  if (recovery === 'none') return steps;

  if (recovery === 'abortAll') {
    const released = stuck.reduce((acc, i) => add(acc, allocation[i]!), zeros(m));
    allocation = allocation.map((r, i) => (stuck.includes(i) ? zeros(m) : r));
    request = request.map((r, i) => (stuck.includes(i) ? zeros(m) : r));
    available = add(available, released);
    aborted = [...aborted, ...stuck];
    push(
      // keep the completion order the detection found (the aborted processes are not in it)
      snap({ finish: allocation.map(() => true), order: shownOrder(), verdict: 'recovered' }),
      'rec.abortAll',
      { set: stuck.map(p), release: vec(released), avail: vec(available) },
      ['abort-all'],
    );
    return steps;
  }

  // Abort one victim at a time; at most n rounds because every round removes a process.
  for (let round = 0; round < n && stuck.length > 0; round++) {
    const v = pickVictim(allocation, stuck);
    const released = allocation[v]!;
    // others holding as many units: the tie goes to the lowest number (L-U12-08)
    const tied = stuck.filter((i) => i !== v && sum(allocation[i]!) === sum(released)).map(p);
    available = add(available, released);
    allocation = allocation.map((r, i) => (i === v ? zeros(m) : r));
    request = request.map((r, i) => (i === v ? zeros(m) : r));
    aborted = [...aborted, v];
    push(
      snap({ deadlocked: stuck, finish: allocation.map((_, i) => !stuck.includes(i) || i === v) }),
      tied.length > 0 ? 'rec.victimTie' : 'rec.victim',
      { n: v, held: sum(released), release: vec(released), avail: vec(available), tied },
      ['victim'],
    );
    ({ stuck, work } = run(false));
    if (stuck.length === 0) {
      push(
        snap({
          work,
          finish: allocation.map(() => true),
          order: shownOrder(),
          verdict: 'recovered',
        }),
        aborted.length === 1 ? 'rec.doneOne' : 'rec.done',
        { count: aborted.length, set: aborted.map(p) },
        ['rerun'],
      );
    } else {
      push(
        snap({
          work,
          deadlocked: stuck,
          finish: finishedNow(),
          order: shownOrder(),
          verdict: 'deadlock',
        }),
        'rec.still',
        { set: stuck.map(p) },
        ['rerun'],
      );
    }
  }
  return steps;
}

export function outcome(trace: Trace<DetState, K>): Verdict | null {
  return trace[trace.length - 1]!.state.verdict;
}

/** Number of processes aborted by the recovery run. */
export function abortedCount(trace: Trace<DetState, K>): number {
  return trace[trace.length - 1]!.state.aborted.length;
}
