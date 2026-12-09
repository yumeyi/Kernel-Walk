import { createRng } from '@/engine/rng';
import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * One scheduling model for four ways of letting a library manage threads:
 *   pool          — requests arrive over time; a fixed set of workers takes them from a FIFO queue
 *   perRequest    — every request gets a brand-new thread (start-up cost, no queue, unbounded threads)
 *   parallelFor   — OpenMP `parallel for`: iterations are split into chunks, static or dynamic
 *   forkJoin      — a recursive divide-and-conquer whose combine steps wait for their two halves
 * Time advances in whole ticks; a worker runs one task at a time and never pre-empts it.
 */
export const MODES = ['pool', 'perRequest', 'parallelFor', 'forkJoin'] as const;
export type Mode = (typeof MODES)[number];
export type Pattern = 'uniform' | 'increasing' | 'random';
export type Schedule = 'static' | 'dynamic';

export interface Input {
  mode: Mode;
  /** Worker threads (pool size / OpenMP threads / fork-join workers). Ignored by perRequest. */
  workers: number;
  /** Requests (pool, perRequest), iterations (parallelFor) or array length (forkJoin). */
  n: number;
  /** Ticks between request arrivals. */
  gap: number;
  /** Service time of one request. */
  cost: number;
  /** Ticks to create and start a thread (perRequest). */
  create: number;
  pattern: Pattern;
  schedule: Schedule;
  /** Iterations per chunk for dynamic scheduling. */
  chunk: number;
  /** Fork-join: ranges up to this size are solved directly. */
  threshold: number;
}

export const LIMITS = {
  workers: [1, 8],
  gap: [0, 6],
  cost: [1, 8],
  create: [0, 4],
  chunk: [1, 8],
  maxTicks: 600,
} as const;
/** Largest `n` per mode; keeps the trace (and the lane diagram) small. */
export const N_RANGE: Record<Mode, readonly [number, number]> = {
  pool: [1, 12],
  perRequest: [1, 12],
  parallelFor: [2, 24],
  forkJoin: [2, 32],
};

export interface Task {
  id: number;
  label: string;
  arrival: number;
  /** Ticks of useful work. */
  cost: number;
  /** Ticks spent creating a thread before the work starts (perRequest only). */
  setup: number;
  deps: number[];
  /** Worker this task is bound to (own thread, static chunk) or null for "any worker". */
  owner: number | null;
  kind: 'work' | 'combine';
}

export type TaskStatus = 'future' | 'ready' | 'running' | 'done';
export interface TaskView {
  status: TaskStatus;
  worker: number | null;
  left: number;
  start: number | null;
  finish: number | null;
}
export interface State {
  time: number;
  tasks: TaskView[];
  /** Task id each worker is running, or null. */
  workers: (number | null)[];
  /** Tasks that could run now but have no worker, in service order. */
  queue: number[];
  busy: number;
  /** Busy ticks spent creating threads rather than doing work. */
  overhead: number;
  maxQueue: number;
  finished: boolean;
  truncated: boolean;
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo;

export function normalize(raw: Input): Input {
  const mode = MODES.includes(raw.mode) ? raw.mode : 'pool';
  const n = clamp(raw.n, N_RANGE[mode]);
  const threshold = clamp(raw.threshold, [1, n]);
  return {
    mode,
    workers: clamp(raw.workers, LIMITS.workers),
    n,
    gap: clamp(raw.gap, LIMITS.gap),
    cost: clamp(raw.cost, LIMITS.cost),
    create: clamp(raw.create, LIMITS.create),
    pattern: (['uniform', 'increasing', 'random'] as const).includes(raw.pattern)
      ? raw.pattern
      : 'uniform',
    schedule: raw.schedule === 'dynamic' ? 'dynamic' : 'static',
    chunk: clamp(raw.chunk, LIMITS.chunk),
    threshold,
  };
}

/** Number of worker threads that exist in this configuration. */
export const workerCount = (i: Input) => (i.mode === 'perRequest' ? i.n : i.workers);

/** Cost of each loop iteration under the chosen pattern (deterministic). */
export function iterationCosts(i: Input): number[] {
  const rng = createRng(7);
  return Array.from({ length: i.n }, (_, k) => {
    if (i.pattern === 'uniform') return i.cost;
    if (i.pattern === 'increasing') return 1 + Math.floor((k * 7) / Math.max(1, i.n - 1));
    return rng.int(1, 8);
  });
}

export function buildTasks(raw: Input): Task[] {
  const i = normalize(raw);
  const tasks: Task[] = [];
  const add = (t: Omit<Task, 'id'>) => {
    tasks.push({ ...t, id: tasks.length });
    return tasks.length - 1;
  };
  switch (i.mode) {
    case 'pool':
    case 'perRequest':
      for (let k = 0; k < i.n; k++)
        add({
          label: `R${k}`,
          arrival: k * i.gap,
          cost: i.cost,
          setup: i.mode === 'perRequest' ? i.create : 0,
          deps: [],
          owner: i.mode === 'perRequest' ? k : null,
          kind: 'work',
        });
      break;
    case 'parallelFor': {
      const costs = iterationCosts(i);
      if (i.schedule === 'static') {
        const base = Math.floor(i.n / i.workers);
        const rem = i.n % i.workers;
        for (let w = 0, lo = 0; w < i.workers && lo < i.n; w++) {
          const size = base + (w < rem ? 1 : 0);
          const hi = lo + size;
          add({
            label: hi - lo === 1 ? `i${lo}` : `i${lo}–${hi - 1}`,
            arrival: 0,
            cost: costs.slice(lo, hi).reduce((a, b) => a + b, 0),
            setup: 0,
            deps: [],
            owner: w,
            kind: 'work',
          });
          lo = hi;
        }
      } else {
        for (let lo = 0; lo < i.n; lo += i.chunk) {
          const hi = Math.min(i.n, lo + i.chunk);
          add({
            label: hi - lo === 1 ? `i${lo}` : `i${lo}–${hi - 1}`,
            arrival: 0,
            cost: costs.slice(lo, hi).reduce((a, b) => a + b, 0),
            setup: 0,
            deps: [],
            owner: null,
            kind: 'work',
          });
        }
      }
      break;
    }
    case 'forkJoin': {
      const build = (lo: number, hi: number): number => {
        if (hi - lo <= i.threshold)
          return add({
            label: `[${lo},${hi})`,
            arrival: 0,
            cost: hi - lo,
            setup: 0,
            deps: [],
            owner: null,
            kind: 'work',
          });
        const mid = Math.floor((lo + hi) / 2);
        const l = build(lo, mid);
        const r = build(mid, hi);
        return add({
          label: `+[${lo},${hi})`,
          arrival: 0,
          cost: 1,
          setup: 0,
          deps: [l, r],
          owner: null,
          kind: 'combine',
        });
      };
      build(0, i.n);
      break;
    }
  }
  return tasks;
}

/**
 * Which ready task each idle worker takes at this moment, as [worker, task] pairs: a task bound to
 * the worker first (its own thread, its static chunk), else the first task any worker may run. One
 * rule for the dispatch and for the queue shown (a task an idle worker takes now is not waiting).
 */
export function assign(
  queue: readonly number[],
  workers: readonly (number | null)[],
  tasks: readonly Task[],
): [number, number][] {
  let q = [...queue];
  const out: [number, number][] = [];
  for (let w = 0; w < workers.length; w++) {
    if (workers[w] !== null) continue;
    const pick =
      q.find((id) => tasks[id]!.owner === w) ?? q.find((id) => tasks[id]!.owner === null);
    if (pick === undefined) continue;
    q = q.filter((id) => id !== pick);
    out.push([w, pick]);
  }
  return out;
}

/** Task labels, passed as an array param so `t` joins them with the locale's list separator. */
const list = (tasks: Task[], ids: number[]) => ids.map((id) => tasks[id]!.label);

export function simulate(raw: Input): Trace<State, StringKey> {
  const input = normalize(raw);
  const tasks = buildTasks(input);
  // fork-join with no split (threshold ≥ n) never combines: the root returns from its base case
  const doneMark =
    input.mode === 'forkJoin' && !tasks.some((x) => x.kind === 'combine') ? 'leaf-done' : 'done';
  const W = workerCount(input);
  const tv: TaskView[] = tasks.map((t) => ({
    status: 'future',
    worker: null,
    left: t.setup + t.cost,
    start: null,
    finish: null,
  }));
  const workers: (number | null)[] = Array(W).fill(null);
  let time = 0;
  let busy = 0;
  let overhead = 0;
  let maxQueue = 0;
  let queue: number[] = [];
  // FIFO: a task queues when it becomes ready (arrival, or its last dependency finishing),
  // so a fork-join combine step goes behind leaves that were already waiting.
  const readySince: number[] = tasks.map(() => Infinity);

  const refreshQueue = () => {
    queue = tasks
      .filter(
        (t) =>
          (tv[t.id]!.status === 'future' || tv[t.id]!.status === 'ready') &&
          t.arrival <= time &&
          t.deps.every((d) => tv[d]!.status === 'done'),
      )
      .map((t) => {
        readySince[t.id] = Math.min(readySince[t.id]!, time);
        return t;
      })
      .sort((a, b) => readySince[a.id]! - readySince[b.id]! || a.id - b.id)
      .map((t) => t.id);
    for (const id of queue) tv[id] = { ...tv[id]!, status: 'ready' };
  };
  const snap = (finished: boolean, truncated: boolean): State => {
    // The queue shown is what waits at this moment: tasks an idle worker takes now are not in it.
    const taken = new Set(assign(queue, workers, tasks).map(([, id]) => id));
    const shown = queue.filter((id) => !taken.has(id));
    // “Longest queue” is the longest queue shown on any step
    maxQueue = Math.max(maxQueue, shown.length);
    return {
      time,
      tasks: tv.map((t) => ({ ...t })),
      workers: [...workers],
      queue: shown,
      busy,
      overhead,
      maxQueue,
      finished,
      truncated,
    };
  };

  const steps: Step<State, StringKey>[] = [];
  refreshQueue();
  steps.push({
    state: snap(false, false),
    narration: {
      key: `init.${input.mode}` as StringKey,
      params: { n: input.n, w: W, tasks: tasks.length },
    },
    marks: ['init'],
  });

  while (time < LIMITS.maxTicks && tv.some((t) => t.status !== 'done')) {
    refreshQueue();
    const arrived = tasks
      .filter(
        (t) => t.arrival === time && input.mode !== 'parallelFor' && input.mode !== 'forkJoin',
      )
      .map((t) => t.id);
    const started: number[] = [];
    for (const [w, pick] of assign(queue, workers, tasks)) {
      queue = queue.filter((id) => id !== pick);
      workers[w] = pick;
      tv[pick] = { ...tv[pick]!, status: 'running', worker: w, start: time };
      started.push(pick);
    }
    const waiting = queue.length;
    const waitingIds = [...queue];

    const t0 = time;
    const finished: number[] = [];
    for (let w = 0; w < W; w++) {
      const id = workers[w];
      if (id === null || id === undefined) continue;
      busy++;
      if (tv[id]!.left > tasks[id]!.cost) overhead++;
      tv[id] = { ...tv[id]!, left: tv[id]!.left - 1 };
    }
    time++;
    for (let w = 0; w < W; w++) {
      const id = workers[w];
      if (id === null || id === undefined || tv[id]!.left > 0) continue;
      tv[id] = { ...tv[id]!, status: 'done', finish: time };
      workers[w] = null;
      finished.push(id);
    }
    // The queue shown after the tick is what is waiting at the new time.
    refreshQueue();
    // Tasks counted as waiting at t0 that a worker freed in this tick takes next: the queue shown
    // no longer lists them (snap), so the narration says why.
    const claimed = assign(queue, workers, tasks)
      .map(([, id]) => id)
      .filter((id) => waitingIds.includes(id));

    const requests = input.mode === 'pool' || input.mode === 'perRequest';
    const running = workers.filter((x) => x !== null).length;
    const p: {
      t: number;
      ids: string[];
      done?: string[];
      next?: string[];
      tNext?: number;
      n?: number;
      q: number;
      free: number;
      create: number;
    } = {
      t: t0,
      ids: [],
      q: waiting,
      free: workers.filter((x) => x === null).length,
      create: input.create,
    };
    let key: StringKey;
    let marks: string[];
    // a finished leaf returns s; a finished combine step returns left + right
    const finishMarks = (ids: number[]) => [
      ...(ids.some((id) => tasks[id]!.kind === 'work') ? ['leaf-done'] : []),
      ...(ids.some((id) => tasks[id]!.kind === 'combine') ? ['done'] : []),
    ];
    if (started.length) {
      const combine = started.some((id) => tasks[id]!.kind === 'combine');
      key =
        input.mode === 'perRequest'
          ? input.create === 0
            ? started.length > 1
              ? 'tick.startThreadFree'
              : 'tick.startThreadFreeOne'
            : started.length > 1
              ? 'tick.startThread'
              : 'tick.startThreadOne'
          : combine
            ? 'tick.startJoin'
            : input.mode === 'forkJoin'
              ? started.length > 1
                ? 'tick.startLeaf'
                : 'tick.startLeafOne'
              : started.length > 1
                ? 'tick.start'
                : 'tick.startOne';
      marks = input.mode === 'forkJoin' ? (combine ? ['join'] : ['take', 'run']) : ['take'];
      p.ids = list(tasks, started);
      // the join step(s): 'tick.startJoin' has a .one variant for a single combine
      if (combine) p.n = started.length;
      // Tasks that finished in the same tick (freeing the worker, or a 1-tick task that started
      // and finished at once) are named too; the lesson adds them after the start sentence.
      if (finished.length) p.done = list(tasks, finished);
      if (claimed.length) {
        p.next = list(tasks, claimed);
        p.tNext = time;
      }
      // the returns of fork-join tasks that finished in this tick are lit too
      if (input.mode === 'forkJoin') marks = [...marks, ...finishMarks(finished)];
    } else if (finished.length) {
      // a per-request thread is destroyed when its request is done; a pool worker is reused
      key =
        input.mode === 'perRequest'
          ? finished.length > 1
            ? 'tick.finishThreadMany'
            : 'tick.finishThread'
          : finished.length > 1
            ? 'tick.finishMany'
            : 'tick.finish';
      const allCompleted = tv.every((t) => t.status === 'done');
      marks =
        requests || allCompleted
          ? [doneMark]
          : input.mode === 'forkJoin'
            ? finishMarks(finished)
            : ['run'];
      p.t = time;
      p.ids = list(tasks, finished);
    } else if (arrived.length) {
      key = arrived.length > 1 ? 'tick.arriveMany' : 'tick.arrive';
      marks = ['submit'];
      p.ids = list(tasks, arrived);
    } else if (waiting > 0) {
      key = waiting === 1 ? 'tick.waitOne' : 'tick.wait';
      marks = [requests ? 'submit' : 'run'];
    } else if (running > 0) {
      // a thread per request is not a worker of a pool
      const perRequest = input.mode === 'perRequest';
      key = perRequest
        ? running > 1
          ? 'tick.runThreads'
          : 'tick.runThreadsOne'
        : running > 1
          ? 'tick.run'
          : 'tick.runOne';
      marks = ['run'];
      p.ids = list(
        tasks,
        workers.filter((x): x is number => x !== null),
      );
    } else {
      key = input.mode === 'perRequest' ? 'tick.idleThreads' : 'tick.idle';
      marks = [requests ? 'submit' : 'run'];
    }
    steps.push({ state: snap(false, false), narration: { key, params: p }, marks });
  }

  const truncated = tv.some((t) => t.status !== 'done');
  const end = snap(!truncated, truncated);
  const m = metrics(end, input);
  steps.push({
    state: end,
    narration: {
      key: truncated ? 'end.truncated' : 'end',
      params: { t: time, util: m.utilPct, speedup: m.speedup.toFixed(2) },
    },
    marks: [doneMark],
  });
  return steps;
}

export function metrics(s: State, raw: Input) {
  const input = normalize(raw);
  const tasks = buildTasks(input);
  const started = s.tasks.filter((t) => t.start !== null);
  const done = s.tasks.filter((t) => t.finish !== null);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  // what a plain sequential loop does: the combine steps exist only because the work was split
  const work = tasks.filter((t) => t.kind === 'work').reduce((a, t) => a + t.cost, 0);
  const W = workerCount(input);
  return {
    time: s.time,
    // multiply first: 92 / 160 × 100 in floating point is 57.4999…, not 57.5
    utilPct: Math.round((s.busy * 100) / (Math.max(1, s.time) * W)),
    avgWait: avg(started.map((t) => t.start! - tasks[s.tasks.indexOf(t)]!.arrival)),
    avgResponse: avg(done.map((t) => t.finish! - tasks[s.tasks.indexOf(t)]!.arrival)),
    maxQueue: s.maxQueue,
    overhead: s.overhead,
    threads: W,
    /** Threads created so far (thread per request: one per request that has started). */
    created: started.length,
    /** Sequential work (no fork, no combine) ÷ elapsed time; only meaningful once the run has finished. */
    speedup: s.time > 0 && s.finished ? work / s.time : 0,
  };
}

export interface CompareRow {
  key: StringKey;
  params: Record<string, number>;
  input: Input;
  m: ReturnType<typeof metrics>;
  truncated: boolean;
}

/** Same workload under the alternatives a learner would try next. */
export function compare(raw: Input): CompareRow[] {
  const i = normalize(raw);
  const rows: { key: StringKey; params: Record<string, number>; input: Input }[] = [];
  if (i.mode === 'pool' || i.mode === 'perRequest') {
    for (const w of [1, 2, 3, 4, 6, 8])
      rows.push({ key: 'cmp.pool', params: { w }, input: { ...i, mode: 'pool', workers: w } });
    rows.push({ key: 'cmp.perRequest', params: {}, input: { ...i, mode: 'perRequest' } });
  } else if (i.mode === 'parallelFor') {
    rows.push({ key: 'cmp.static', params: {}, input: { ...i, schedule: 'static' } });
    for (const c of [1, 2, 4])
      rows.push({
        key: 'cmp.dynamic',
        params: { c },
        input: { ...i, schedule: 'dynamic', chunk: c },
      });
  } else {
    for (const k of [1, 2, 4, 8, 16])
      if (k <= i.n)
        rows.push({ key: 'cmp.threshold', params: { k }, input: { ...i, threshold: k } });
  }
  return rows.map((r) => {
    const trace = simulate(r.input);
    const last = trace[trace.length - 1]!.state;
    return { ...r, m: metrics(last, r.input), truncated: last.truncated };
  });
}
