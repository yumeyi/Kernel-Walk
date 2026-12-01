import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Tick-based simulation of a preemptive fixed-priority scheduler with one mutex.
 *  - inversion:  low-priority L holds the lock H needs, and a medium-priority M keeps preempting L.
 *                Fix: priority inheritance (L runs with H's priority while H waits for it).
 *  - starvation: a steady supply of higher-priority work keeps the low-priority task off the CPU.
 *                Fix: aging (a waiting task's priority rises by 1 for every AGING_PERIOD ticks of
 *                waiting; the boost is kept once earned).
 * Higher number = higher priority. On a tie the task that ran in the previous tick keeps the CPU, otherwise the lower index wins. Locking and unlocking take no time.
 */

export const SCENARIOS = ['inversion', 'starvation'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const AGING_PERIOD = 4;
export const MAX_TICKS = 40;

export type TaskOp = { kind: 'run'; ticks: number } | { kind: 'lock' } | { kind: 'unlock' };

export interface TaskDef {
  name: string;
  priority: number;
  arrival: number;
  ops: readonly TaskOp[];
}

export const TASKS: Record<ScenarioId, readonly TaskDef[]> = {
  // index 0 = highest priority first, for readability
  inversion: [
    {
      name: 'H',
      priority: 3,
      arrival: 2,
      ops: [{ kind: 'lock' }, { kind: 'run', ticks: 2 }, { kind: 'unlock' }],
    },
    { name: 'M', priority: 2, arrival: 3, ops: [{ kind: 'run', ticks: 6 }] },
    {
      name: 'L',
      priority: 1,
      arrival: 0,
      ops: [
        { kind: 'lock' },
        { kind: 'run', ticks: 4 },
        { kind: 'unlock' },
        { kind: 'run', ticks: 1 },
      ],
    },
  ],
  starvation: [
    { name: 'H1', priority: 2, arrival: 0, ops: [{ kind: 'run', ticks: 4 }] },
    { name: 'H2', priority: 2, arrival: 2, ops: [{ kind: 'run', ticks: 4 }] },
    { name: 'H3', priority: 2, arrival: 6, ops: [{ kind: 'run', ticks: 4 }] },
    { name: 'L', priority: 1, arrival: 0, ops: [{ kind: 'run', ticks: 3 }] },
  ],
};

/** `absent`: the task has not arrived yet; `future`: the tick has not been simulated yet. */
export type TickStatus = 'future' | 'absent' | 'ready' | 'run' | 'blocked' | 'done';

export interface LiveState {
  /** Ticks completed so far (the next tick to simulate). */
  t: number;
  /** Task that ran in the latest tick (index) or null when idle. */
  running: number | null;
  status: readonly TickStatus[];
  /** Effective priorities now. */
  priority: readonly number[];
  /** Mutex owner (task index) or null. */
  owner: number | null;
  /** Status of every task in every tick so far: history[tick][task]. */
  history: readonly (readonly TickStatus[])[];
  /** Finish tick of each task (null while unfinished). */
  finished: readonly (number | null)[];
  /** Ticks in which H was blocked on the lock while a task other than the lock owner (M) ran. */
  inversionTicks: number;
  /** Ticks in which H was blocked on the lock at all (whoever ran). */
  blockedTicks: number;
  /** Ticks each task spent waiting in the ready queue. */
  waitedTicks: readonly number[];
  /** What happened in the latest tick (arrivals, lock events, inheritance, aging, …). */
  events: readonly { key: StringKey; params: Record<string, string | number> }[];
}

interface Runtime {
  opIndex: number;
  /** Ticks left in the current run op. */
  left: number;
  done: boolean;
  blockedOn: boolean;
  /** Ticks spent waiting in the ready queue since it last ran (for aging). */
  waitedSince: number;
  boost: number;
  inherited: number;
}

export function simulate(id: ScenarioId, fix: boolean): Trace<LiveState, StringKey> {
  const defs = TASKS[id];
  const n = defs.length;
  const rt: Runtime[] = defs.map(() => ({
    opIndex: 0,
    left: 0,
    done: false,
    blockedOn: false,
    waitedSince: 0,
    boost: 0,
    inherited: 0,
  }));
  let owner: number | null = null;
  const history: TickStatus[][] = [];
  const finished: (number | null)[] = defs.map(() => null);
  const waited: number[] = defs.map(() => 0);
  let inversionTicks = 0;
  let blockedTicks = 0;
  let lastRunning: number | null = null;

  const eff = (i: number) =>
    Math.max(defs[i]!.priority + (fix && id === 'starvation' ? rt[i]!.boost : 0), rt[i]!.inherited);
  const snapshot = (
    t: number,
    running: number | null,
    status: TickStatus[],
    events: LiveState['events'] = [],
  ): LiveState => ({
    t,
    running,
    status,
    priority: defs.map((_, i) => eff(i)),
    owner,
    history: history.map((h) => [...h]),
    finished: [...finished],
    inversionTicks,
    blockedTicks,
    waitedTicks: [...waited],
    events,
  });

  const steps: Step<LiveState, StringKey>[] = [
    {
      state: snapshot(
        0,
        null,
        defs.map(() => 'future'),
      ),
      narration: {
        key: id === 'inversion' ? 'start.inversion' : 'start.starvation',
        params: { fix: fix ? 1 : 0 },
      },
      marks: [],
    },
  ];

  for (let t = 0; t < MAX_TICKS; t++) {
    const events: { key: StringKey; params: Record<string, string | number> }[] = [];
    const arrived = (i: number) => defs[i]!.arrival <= t && !rt[i]!.done;
    const runnable = () => defs.map((_, i) => i).filter((i) => arrived(i) && !rt[i]!.blockedOn);
    if (defs.every((_, i) => rt[i]!.done)) break;
    for (const i of defs.map((_, k) => k))
      if (defs[i]!.arrival === t)
        events.push({ key: 'ev.arrive', params: { task: defs[i]!.name, p: defs[i]!.priority } });

    let running: number | null = null;
    // Zero-time operations (lock / unlock / finish) are processed until a task can run a tick.
    for (let guard = 0; guard < 20 && running === null; guard++) {
      const cand = runnable();
      if (cand.length === 0) break;
      // Highest effective priority; on a tie the task that ran last keeps the CPU, then the lower index.
      const better = (i: number, b: number) =>
        eff(i) !== eff(b)
          ? eff(i) > eff(b)
          : i === lastRunning
            ? b !== lastRunning
            : b !== lastRunning && i < b;
      const pick = cand.reduce((b, i) => (better(i, b) ? i : b));
      const r = rt[pick]!;
      const ops = defs[pick]!.ops;
      const op = ops[r.opIndex];
      if (!op) {
        r.done = true;
        finished[pick] = t;
        events.push({ key: 'ev.finish', params: { task: defs[pick]!.name, t } });
        continue;
      }
      if (op.kind === 'run') {
        if (r.left === 0) r.left = op.ticks;
        running = pick;
      } else if (op.kind === 'lock') {
        if (owner === null) {
          owner = pick;
          r.opIndex++;
          events.push({ key: 'ev.lock', params: { task: defs[pick]!.name } });
        } else {
          r.blockedOn = true;
          events.push({
            key: 'ev.block',
            params: { task: defs[pick]!.name, owner: defs[owner]!.name },
          });
          if (fix && id === 'inversion' && eff(pick) > eff(owner)) {
            rt[owner]!.inherited = eff(pick);
            events.push({
              key: 'ev.inherit',
              params: { owner: defs[owner]!.name, p: eff(pick), task: defs[pick]!.name },
            });
          }
        }
      } else {
        // unlock: hand the mutex to the highest-priority waiter
        owner = null;
        rt[pick]!.inherited = 0;
        r.opIndex++;
        events.push({ key: 'ev.unlock', params: { task: defs[pick]!.name } });
        const waiters = defs.map((_, i) => i).filter((i) => rt[i]!.blockedOn);
        if (waiters.length > 0) {
          const w = waiters.reduce((b, i) => (eff(i) > eff(b) ? i : b));
          rt[w]!.blockedOn = false;
          rt[w]!.opIndex++; // its lock operation completes
          owner = w;
          events.push({ key: 'ev.handoff', params: { task: defs[w]!.name } });
        }
      }
    }

    const status: TickStatus[] = defs.map((_, i) => {
      if (rt[i]!.done) return 'done';
      if (defs[i]!.arrival > t) return 'absent';
      if (i === running) return 'run';
      return rt[i]!.blockedOn ? 'blocked' : 'ready';
    });
    // Metrics and bookkeeping for this tick.
    if (running !== null) {
      const r = rt[running]!;
      r.left--;
      if (r.left === 0) r.opIndex++;
      r.waitedSince = 0;
    }
    defs.forEach((_, i) => {
      if (status[i] === 'ready') {
        waited[i]!++;
        rt[i]!.waitedSince++;
        if (fix && id === 'starvation' && rt[i]!.waitedSince % AGING_PERIOD === 0) {
          rt[i]!.boost++;
          events.push({ key: 'ev.age', params: { task: defs[i]!.name, p: eff(i) } });
        }
      }
    });
    const hIdx = 0; // the highest-priority task of the inversion scenario
    if (id === 'inversion' && status[hIdx] === 'blocked') {
      blockedTicks++;
      if (running !== null && running !== owner) inversionTicks++;
    }
    lastRunning = running;
    history.push(status);
    for (let i = 0; i < n; i++) {
      if (rt[i]!.done && finished[i] === null) finished[i] = t + 1;
    }
    // A task that just completed its last run op is finished at the start of the next tick; record it now.
    defs.forEach((d, i) => {
      if (!rt[i]!.done && rt[i]!.opIndex >= d.ops.length && finished[i] === null) {
        rt[i]!.done = true;
        finished[i] = t + 1;
        events.push({ key: 'ev.finish', params: { task: d.name, t: t + 1 } });
      }
    });
    steps.push({
      state: snapshot(t + 1, running, status, events),
      narration:
        running === null
          ? { key: 'tick.idle', params: { t } }
          : { key: 'tick.run', params: { t, task: defs[running]!.name, p: eff(running) } },
      marks: [
        'sched',
        ...(events.some((e) => e.key === 'ev.lock') ? ['lock'] : []),
        ...(events.some((e) => e.key === 'ev.block') ? ['lock-block'] : []),
        ...(events.some((e) => e.key === 'ev.unlock') ? ['unlock'] : []),
        ...(events.some((e) => e.key === 'ev.inherit') ? ['inherit'] : []),
        ...(events.some((e) => e.key === 'ev.age') ? ['age'] : []),
      ],
    });
  }
  return steps;
}

export interface LiveMetrics {
  /** Finish tick per task name. */
  finish: Record<string, number | null>;
  inversionTicks: number;
  blockedTicks: number;
  waited: Record<string, number>;
}

export function metrics(id: ScenarioId, trace: Trace<LiveState, StringKey>): LiveMetrics {
  const last = trace[trace.length - 1]!.state;
  const defs = TASKS[id];
  return {
    finish: Object.fromEntries(defs.map((d, i) => [d.name, last.finished[i] ?? null])),
    inversionTicks: last.inversionTicks,
    blockedTicks: last.blockedTicks,
    waited: Object.fromEntries(defs.map((d, i) => [d.name, last.waitedTicks[i]!])),
  };
}
