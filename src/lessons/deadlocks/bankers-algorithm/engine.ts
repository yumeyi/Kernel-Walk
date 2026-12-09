import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Banker's algorithm for multiple instances per resource type (n processes, m types).
 *  - Need = Max − Allocation.
 *  - Safety algorithm: Work = Available; repeatedly pick the lowest-numbered unfinished process
 *    whose Need ≤ Work, let it finish and release its Allocation. Safe iff all can finish.
 *    (Any safe sequence proves safety; the textbook may list a different one.)
 *  - Resource-request algorithm: Request ≤ Need, else error; Request ≤ Available, else wait;
 *    pretend to allocate, run the safety algorithm, and grant only if the result is safe.
 */

export const LIMITS = { maxProcesses: 6, maxResources: 4, maxValue: 20 } as const;
export const RESOURCE_NAMES = ['A', 'B', 'C', 'D'] as const;

export interface Request {
  process: number;
  amount: number[];
}

export interface BankerInput {
  allocation: number[][];
  max: number[][];
  available: number[];
  request: Request | null;
}

export type Verdict =
  'safe' | 'unsafe' | 'granted' | 'denied-exceeds' | 'denied-unavailable' | 'denied-unsafe';

export interface BankerState {
  /** Matrices as currently shown (they reflect the pretend allocation during a request test). */
  allocation: number[][];
  need: number[][];
  available: number[];
  /** The safety algorithm's Work vector: null outside the run (before `work = available`, after a denial). */
  work: number[] | null;
  finish: boolean[];
  /** Processes in the order they finished in the safety run so far. */
  order: number[];
  /** Process examined on this step, and whether it can finish. */
  candidate: number | null;
  candidateOk: boolean | null;
  /** Index of the request's process while a request is being tested. */
  requester: number | null;
  verdict: Verdict | null;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

/** Makes dimensions consistent, clamps values, and raises Max to at least Allocation. */
export function normalize(input: BankerInput): BankerInput {
  const n = clampInt(input.allocation.length, 1, LIMITS.maxProcesses);
  const m = clampInt(input.available.length, 1, LIMITS.maxResources);
  const cell = (row: number[] | undefined, j: number) =>
    clampInt(row?.[j] ?? 0, 0, LIMITS.maxValue);
  const allocation = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => cell(input.allocation[i], j)),
  );
  const max = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => Math.max(cell(input.max[i], j), allocation[i]![j]!)),
  );
  const available = Array.from({ length: m }, (_, j) => cell(input.available, j));
  const r = input.request;
  const request =
    r && Number.isInteger(r.process) && r.process >= 0 && r.process < n
      ? { process: r.process, amount: Array.from({ length: m }, (_, j) => cell(r.amount, j)) }
      : null;
  return { allocation, max, available, request };
}

const sub = (a: readonly number[], b: readonly number[]) => a.map((x, j) => x - b[j]!);
const add = (a: readonly number[], b: readonly number[]) => a.map((x, j) => x + b[j]!);
const leq = (a: readonly number[], b: readonly number[]) => a.every((x, j) => x <= b[j]!);
// i18n-ok: a resource vector (3, 2, 1) is a tuple, not a list of names
const vec = (a: readonly number[]) => a.join(', ');

export function needOf(input: Pick<BankerInput, 'allocation' | 'max'>): number[][] {
  return input.max.map((row, i) => sub(row, input.allocation[i]!));
}

/** Pure safety check without tracing (used by the request test and the unit tests). */
export function safeSequence(
  allocation: number[][],
  need: number[][],
  available: number[],
): number[] | null {
  const n = allocation.length;
  const finish = new Array<boolean>(n).fill(false);
  let work = [...available];
  const order: number[] = [];
  for (;;) {
    const i = finish.findIndex((f, k) => !f && leq(need[k]!, work));
    if (i < 0) break;
    finish[i] = true;
    work = add(work, allocation[i]!);
    order.push(i);
  }
  return order.length === n ? order : null;
}

type K = StringKey;
const p = (i: number) => `P${i}`;

export function simulate(raw: BankerInput): Trace<BankerState, K> {
  const input = normalize(raw);
  const n = input.allocation.length;
  let allocation = input.allocation.map((r) => [...r]);
  let available = [...input.available];
  let need = needOf(input);
  const steps: Step<BankerState, K>[] = [];
  const req = input.request;

  const snap = (over: Partial<BankerState>): BankerState => ({
    allocation,
    need,
    available,
    work: null,
    finish: new Array<boolean>(n).fill(false),
    order: [],
    candidate: null,
    candidateOk: null,
    requester: req?.process ?? null,
    verdict: null,
    ...over,
  });
  const push = (
    state: BankerState,
    key: K,
    params: Record<string, string | number | readonly string[]> = {},
    marks: string[] = [],
  ) => steps.push({ state, narration: { key, params }, marks });

  push(snap({}), req ? 'start.request' : 'start.safety', {
    avail: vec(available),
    n: req?.process ?? 0,
    req: req ? vec(req.amount) : '',
  });

  const original = { allocation, need, available };
  let denied: Verdict | null = null;

  if (req) {
    const i = req.process;
    if (!leq(req.amount, need[i]!)) {
      denied = 'denied-exceeds';
      push(snap({}), 'req.exceeds', { n: i, req: vec(req.amount), need: vec(need[i]!) }, [
        'req-check1',
        'req-error',
      ]);
    } else if (!leq(req.amount, available)) {
      denied = 'denied-unavailable';
      push(snap({}), 'req.unavailable', { n: i, req: vec(req.amount), avail: vec(available) }, [
        'req-check1',
        'req-check2',
        'req-wait',
      ]);
    } else {
      push(
        snap({}),
        'req.ok',
        { n: i, req: vec(req.amount), need: vec(need[i]!), avail: vec(available) },
        ['req-check1', 'req-check2'],
      );
      // Pretend to allocate.
      available = sub(available, req.amount);
      allocation = allocation.map((r, k) => (k === i ? add(r, req.amount) : r));
      need = need.map((r, k) => (k === i ? sub(r, req.amount) : r));
      push(
        snap({}),
        'req.pretend',
        { n: i, avail: vec(available), alloc: vec(allocation[i]!), need: vec(need[i]!) },
        ['req-pretend'],
      );
    }
  }

  if (!denied) {
    // Safety algorithm on the (possibly pretended) state.
    let work = [...available];
    const finish = new Array<boolean>(n).fill(false);
    const order: number[] = [];
    push(snap({ work, finish: [...finish] }), 'safety.init', { work: vec(work) }, ['safety-init']);
    for (;;) {
      let progressed = false;
      for (let i = 0; i < n; i++) {
        if (finish[i]) continue;
        if (leq(need[i]!, work)) {
          const before = work;
          work = add(work, allocation[i]!);
          finish[i] = true;
          order.push(i);
          progressed = true;
          push(
            snap({ work, finish: [...finish], order: [...order], candidate: i, candidateOk: true }),
            // the last one to finish: nothing to start again from (L-U12-05)
            order.length === n ? 'scan.okLast' : 'scan.ok',
            {
              n: i,
              need: vec(need[i]!),
              work: vec(before),
              release: vec(allocation[i]!),
              newWork: vec(work),
            },
            ['scan', 'release'],
          );
          break; // restart the search from P0
        }
        // the last unfinished process of a pass in which nobody finished: no next one to try
        const lastTry = !finish.some((f, j) => j > i && !f);
        push(
          snap({ work, finish: [...finish], order: [...order], candidate: i, candidateOk: false }),
          lastTry ? 'scan.failLast' : 'scan.fail',
          { n: i, need: vec(need[i]!), work: vec(work) },
          ['scan'],
        );
      }
      if (!progressed) break;
      if (order.length === n) break;
    }
    const safe = order.length === n;
    const stuck = finish.map((f, i) => (f ? -1 : i)).filter((i) => i >= 0);
    const verdict: Verdict = req ? (safe ? 'granted' : 'denied-unsafe') : safe ? 'safe' : 'unsafe';
    const base = { work, finish: [...finish], order: [...order] };
    if (safe) {
      push(
        snap({ ...base, verdict }),
        req ? 'end.granted' : 'end.safe',
        { seq: order.map(p).join(' → ') },
        req ? ['safe', 'req-grant'] : ['safe'],
      );
    } else {
      // A denied request restores the original state; an unsafe initial state is shown as is.
      if (req) {
        allocation = original.allocation;
        need = original.need;
        available = original.available;
      }
      // After a rollback the pretend run's Work/finish marks no longer describe what is shown.
      const shown = req
        ? { work: null, finish: new Array<boolean>(n).fill(false), order: [] }
        : base;
      push(
        snap({ ...shown, verdict }),
        // an all-zero request changes nothing: the state was already unsafe
        req
          ? req.amount.every((x) => x === 0)
            ? 'end.deniedUnsafeZero'
            : 'end.deniedUnsafe'
          : 'end.unsafe',
        { stuck: stuck.map(p) },
        ['unsafe', ...(req ? ['req-restore'] : [])],
      );
    }
  } else {
    // Denied before the safety run: nothing to restore, state unchanged.
    push(
      snap({ verdict: denied }),
      denied === 'denied-exceeds' ? 'end.exceeds' : 'end.wait',
      {
        n: req!.process,
      },
      denied === 'denied-exceeds' ? ['req-error'] : ['req-wait'],
    );
  }
  return steps;
}

export function outcome(trace: Trace<BankerState, K>): Verdict | null {
  return trace[trace.length - 1]!.state.verdict;
}
