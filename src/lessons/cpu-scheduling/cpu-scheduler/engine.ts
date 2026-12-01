import type { Step, Trace } from '@/engine/trace';
import { LIMITS } from './presets';
import type { StringKey } from './strings';

/*
 * CPU scheduling simulator: discrete time, one step per time unit.
 *
 * Conventions (stated in the lesson text):
 *  - Smaller priority number = higher priority.
 *  - Ties are broken by earlier arrival, then by lower process index (P1 before P2).
 *  - RR / MLQ / MLFQ: a process arriving at time t is queued before a process whose quantum
 *    expires at t.
 *  - RR / MLQ: a quantum expiry with no other ready process lets the current process continue (no
 *    switch). MLFQ always demotes and requeues on expiry.
 *  - MLQ / MLFQ: a process preempted by a higher-priority queue returns to the head of its own
 *    queue and keeps the unused part of its quantum.
 *  - Context-switch cost applies whenever the CPU moves to a different process (not on the very
 *    first dispatch). An arrival during a switch does not interrupt it.
 */

export const ALGORITHMS = [
  'fcfs',
  'sjf',
  'srtf',
  'priority',
  'priority-p',
  'rr',
  'mlq',
  'mlfq',
] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

export interface ProcessSpec {
  id: string;
  arrival: number;
  burst: number;
  /** Smaller = higher priority. Used by priority algorithms. */
  priority: number;
  /** MLQ only: 0 = foreground (RR), 1 = background (FCFS). */
  queue: number;
}

export interface SchedulerConfig {
  algorithm: Algorithm;
  /** RR quantum, also the MLQ foreground quantum. */
  quantum: number;
  /** MLFQ quanta for levels 0 and 1; level 2 is FCFS. */
  mlfqQuanta: [number, number];
  /** Priority algorithms: raise priority by one after this many time units waiting (0 = off). */
  aging: number;
  /** Time units consumed by each context switch. */
  contextSwitch: number;
}

export interface SchedulerInput {
  processes: ProcessSpec[];
  config: SchedulerConfig;
}

export type ProcState = 'new' | 'ready' | 'running' | 'switching' | 'done';

export interface ProcView {
  id: string;
  index: number;
  arrival: number;
  burst: number;
  remaining: number;
  priority: number;
  level: number;
  state: ProcState;
  firstRun: number | null;
  completion: number | null;
}

export interface Segment {
  kind: 'run' | 'cs' | 'idle';
  /** Process index for run / cs (target of the switch). */
  proc: number | null;
  start: number;
  end: number;
}

export type SchedEvent =
  | { kind: 'arrive'; proc: number; level: number }
  | { kind: 'complete'; proc: number }
  | { kind: 'quantum'; proc: number; fromLevel: number; toLevel: number }
  | { kind: 'quantum-continue'; proc: number }
  /**
   * `reason`: `by` arrived at this tick, was just raised by aging, or arrived during the context
   * switch to `proc` (`switch`) or was raised by aging during it (`switch-aging`) and is checked
   * once that switch completes (arrivals and aging never interrupt a switch).
   * `beforeRun`: for `arrival`/`aging`, the switch to `proc` completed at the previous tick, so
   * `proc` is preempted before it has run.
   */
  | { kind: 'preempt'; proc: number; by: number; reason: PreemptReason; beforeRun?: true }
  | { kind: 'select'; proc: number }
  | { kind: 'cs'; from: number; to: number }
  | { kind: 'cs-continue'; to: number }
  | { kind: 'aging'; proc: number; priority: number }
  | { kind: 'idle' }
  | { kind: 'finish' };

export type PreemptReason = 'arrival' | 'aging' | 'switch' | 'switch-aging';

export interface SchedState {
  /** The step describes decisions at `time` and what the CPU does during [time, time + 1). */
  time: number;
  procs: ProcView[];
  /** Ready queues (process indices). One queue except MLQ (2) and MLFQ (3). */
  queues: number[][];
  /** What the CPU does during this time unit. */
  cpu: Segment['kind'] | 'none';
  cpuProc: number | null;
  segments: readonly Segment[];
  events: SchedEvent[];
  /** Number of context switches initiated up to this step. */
  switches: number;
  done: boolean;
  /** True if the simulation hit MAX_TIME before all processes completed. */
  truncated?: boolean;
}

export const MAX_TIME = 2000;

const PREEMPTIVE: ReadonlySet<Algorithm> = new Set(['srtf', 'priority-p', 'mlq', 'mlfq']);

export function queueCount(a: Algorithm) {
  return a === 'mlq' ? 2 : a === 'mlfq' ? 3 : 1;
}

export function usesPriority(a: Algorithm) {
  return a === 'priority' || a === 'priority-p';
}

interface Proc {
  spec: ProcessSpec;
  index: number;
  remaining: number;
  priority: number;
  level: number;
  state: ProcState;
  firstRun: number | null;
  completion: number | null;
  quantumUsed: number;
  waited: number;
}

/** Marks in code.ts for each preemption cause. */
const PREEMPT_MARK: Record<PreemptReason, string> = {
  arrival: 'preempt',
  aging: 'preempt-aging',
  switch: 'preempt-switch',
  // Same code path: the recheck after the switch, whatever made the waiting process better.
  'switch-aging': 'preempt-switch',
};

/** Marks in code.ts that each event kind highlights. */
const EVENT_MARK: Record<SchedEvent['kind'], string> = {
  arrive: 'arrive',
  complete: 'complete',
  quantum: 'quantum',
  'quantum-continue': 'quantum-check',
  preempt: 'preempt',
  select: 'select',
  cs: 'cs',
  'cs-continue': 'cs',
  aging: 'aging',
  idle: 'idle',
  finish: 'complete',
};

// The UI limits (LIMITS) are tighter than what the engine tolerates: MAX_TIME truncates long runs, so
// engine tests may exceed them. Sanitizing only repairs what would break the run (NaN, negatives,
// unknown queue) and caps absurd magnitudes.
const HARD_MAX = 1e6;
const HARD_PROCS = 64;
const clampInt = (v: number, [lo]: readonly [number, number], fallback: number) =>
  Math.max(lo, Math.min(HARD_MAX, Number.isFinite(v) ? Math.round(v) : fallback));

/**
 * Repair every field. The inputs panel already clamps to the UI limits, but a stale or hand-built
 * input (URL, tests, future callers) must degrade to a valid run instead of throwing or producing NaN.
 */
export function sanitizeInput(input: SchedulerInput): SchedulerInput {
  const { config } = input;
  const algorithm = ALGORITHMS.includes(config.algorithm) ? config.algorithm : 'fcfs';
  const quanta = Array.isArray(config.mlfqQuanta) ? config.mlfqQuanta : [4, 8];
  return {
    processes: (input.processes ?? []).slice(0, HARD_PROCS).map((p, i) => ({
      id: typeof p.id === 'string' && p.id ? p.id.slice(0, 8) : `P${i + 1}`,
      arrival: clampInt(p.arrival, LIMITS.arrival, 0),
      burst: clampInt(p.burst, LIMITS.burst, 1),
      priority: clampInt(p.priority, LIMITS.priority, 0),
      queue: p.queue === 1 ? 1 : 0,
    })),
    config: {
      algorithm,
      quantum: clampInt(config.quantum, LIMITS.quantum, 4),
      mlfqQuanta: [
        clampInt(quanta[0] as number, LIMITS.quantum, 4),
        clampInt(quanta[1] as number, LIMITS.quantum, 8),
      ],
      aging: clampInt(config.aging, LIMITS.aging, 0),
      contextSwitch: clampInt(config.contextSwitch, LIMITS.cs, 0),
    },
  };
}

export function simulate(raw: SchedulerInput): Trace<SchedState, StringKey> {
  const input = sanitizeInput(raw);
  const { config } = input;
  const alg = config.algorithm;
  const procs: Proc[] = input.processes.map((spec, index) => ({
    spec,
    index,
    remaining: spec.burst,
    priority: spec.priority,
    level: 0,
    state: 'new',
    firstRun: null,
    completion: null,
    quantumUsed: 0,
    waited: 0,
  }));
  const queues: number[][] = Array.from({ length: queueCount(alg) }, () => []);
  let segments: Segment[] = [];
  const steps: Step<SchedState, StringKey>[] = [];

  let running: number | null = null;
  let cs: { to: number; left: number } | null = null;
  /** Processes raised by aging while the current context switch was in progress. */
  const agedDuringSwitch = new Set<number>();
  let lastRan: number | null = null;
  let switches = 0;

  const p = (i: number) => procs[i]!;
  const allDone = () => procs.every((x) => x.state === 'done');

  const quantumOf = (x: Proc): number => {
    if (alg === 'rr') return config.quantum;
    if (alg === 'mlq') return x.spec.queue === 0 ? config.quantum : Infinity;
    if (alg === 'mlfq')
      return x.level === 0 ? config.mlfqQuanta[0] : x.level === 1 ? config.mlfqQuanta[1] : Infinity;
    return Infinity;
  };

  /** Lower key = scheduled first; tie → arrival, then index. */
  const key = (x: Proc): number => {
    switch (alg) {
      case 'sjf':
      case 'srtf':
        return x.remaining;
      case 'priority':
      case 'priority-p':
        return x.priority;
      default:
        return 0;
    }
  };
  const better = (a: Proc, b: Proc) =>
    key(a) - key(b) || a.spec.arrival - b.spec.arrival || a.index - b.index;

  const bestIn = (q: number[]): number | null => {
    if (q.length === 0) return null;
    if (alg === 'sjf' || alg === 'srtf' || usesPriority(alg)) {
      return q.reduce((best, i) => (better(p(i), p(best)) < 0 ? i : best));
    }
    return q[0]!; // FIFO order
  };

  /** Highest non-empty queue level, or -1. */
  const topLevel = () => queues.findIndex((q) => q.length > 0);

  const levelOf = (x: Proc) => (alg === 'mlq' ? x.spec.queue : alg === 'mlfq' ? x.level : 0);

  const enqueue = (i: number, atHead = false) => {
    const x = p(i);
    x.state = 'ready';
    const q = queues[levelOf(x)]!;
    if (atHead) q.unshift(i);
    else q.push(i);
  };

  const remove = (i: number) => {
    for (const q of queues) {
      const at = q.indexOf(i);
      if (at >= 0) q.splice(at, 1);
    }
  };

  const pushSegment = (kind: Segment['kind'], proc: number | null, t: number) => {
    const last = segments[segments.length - 1];
    // Copy-on-write on the tail element so earlier steps share immutable Segment objects.
    if (last && last.kind === kind && last.proc === proc && last.end === t) {
      segments = [...segments.slice(0, -1), { ...last, end: t + 1 }];
    } else {
      segments = [...segments, { kind, proc, start: t, end: t + 1 }];
    }
  };

  const snapshot = (
    t: number,
    events: SchedEvent[],
    cpu: SchedState['cpu'],
    cpuProc: number | null,
    done: boolean,
  ) => {
    const state: SchedState = {
      time: t,
      procs: procs.map((x) => ({
        id: x.spec.id,
        index: x.index,
        arrival: x.spec.arrival,
        burst: x.spec.burst,
        remaining: x.remaining,
        priority: x.priority,
        level: levelOf(x),
        state: x.state,
        firstRun: x.firstRun,
        completion: x.completion,
      })),
      queues: queues.map((q) => [...q]),
      cpu,
      cpuProc,
      segments,
      events,
      switches,
      done,
    };
    const marks = [
      ...new Set(
        events.map((e) => (e.kind === 'preempt' ? PREEMPT_MARK[e.reason] : EVENT_MARK[e.kind])),
      ),
    ];
    if (cpu === 'run' && !marks.includes('run')) marks.push('run');
    steps.push({
      state,
      narration: { key: done ? 'step.finish' : 'step.tick', params: { t } },
      marks,
    });
  };

  if (procs.length === 0) {
    snapshot(0, [{ kind: 'finish' }], 'none', null, true);
    return steps;
  }

  for (let t = 0; t < MAX_TIME; t++) {
    const events: SchedEvent[] = [];

    // 1. Arrivals (input order breaks ties).
    for (const x of procs) {
      if (x.spec.arrival === t) {
        enqueue(x.index);
        events.push({ kind: 'arrive', proc: x.index, level: levelOf(x) });
      }
    }

    // 2. Completion of the process that ran during the previous unit.
    if (running !== null && p(running).remaining === 0) {
      const x = p(running);
      x.state = 'done';
      x.completion = t;
      events.push({ kind: 'complete', proc: running });
      running = null;
    }

    if (allDone()) {
      events.push({ kind: 'finish' });
      snapshot(t, events, 'none', null, true);
      return steps;
    }

    // 2.5 Aging of waiting processes (before preemption/dispatch so an aged-up task can preempt at t).
    if (usesPriority(alg) && config.aging > 0) {
      for (const i of queues[0]!) {
        const x = p(i);
        if (x.spec.arrival >= t) continue;
        x.waited += 1;
        if (x.waited >= config.aging && x.priority > 0) {
          x.waited = 0;
          x.priority -= 1;
          events.push({ kind: 'aging', proc: i, priority: x.priority });
          if (cs) agedDuringSwitch.add(i);
        }
      }
    }

    // 3. Quantum expiry.
    if (running !== null) {
      const x = p(running);
      if (x.quantumUsed >= quantumOf(x)) {
        x.quantumUsed = 0;
        if (alg === 'mlfq') {
          const from = x.level;
          x.level = Math.min(2, x.level + 1);
          events.push({ kind: 'quantum', proc: running, fromLevel: from, toLevel: x.level });
          enqueue(running);
          running = null;
        } else if (queues[levelOf(x)]!.length > 0) {
          events.push({
            kind: 'quantum',
            proc: running,
            fromLevel: levelOf(x),
            toLevel: levelOf(x),
          });
          enqueue(running);
          running = null;
        } else {
          events.push({ kind: 'quantum-continue', proc: running });
        }
      }
    }

    // 4. Preemption by a better ready process.
    if (running !== null && PREEMPTIVE.has(alg)) {
      const x = p(running);
      let challenger: number | null = null;
      if (alg === 'mlq' || alg === 'mlfq') {
        const top = topLevel();
        if (top >= 0 && top < levelOf(x)) challenger = queues[top]![0]!;
      } else {
        const b = bestIn(queues[0]!);
        if (b !== null && key(p(b)) < key(x)) challenger = b;
      }
      if (challenger !== null) {
        // A better process already waiting can only have arrived during the switch to `running`
        // (otherwise it would have preempted on arrival) or been raised by aging, either at this
        // tick or while that switch was in progress.
        const reason: PreemptReason =
          p(challenger).spec.arrival === t
            ? 'arrival'
            : events.some((ev) => ev.kind === 'aging' && ev.proc === challenger)
              ? 'aging'
              : agedDuringSwitch.has(challenger)
                ? 'switch-aging'
                : 'switch';
        // The switch to `running` completed last tick and it has not run yet: its state stays
        // 'switching' until the execute step sets 'running'.
        const beforeRun = (reason === 'arrival' || reason === 'aging') && x.state === 'switching';
        events.push({
          kind: 'preempt',
          proc: running,
          by: challenger,
          reason,
          ...(beforeRun ? { beforeRun: true as const } : {}),
        });
        enqueue(running, alg === 'mlq' || alg === 'mlfq');
        running = null;
      }
    }

    // 5. Dispatch.
    if (cs) {
      events.push({ kind: 'cs-continue', to: cs.to });
    } else if (running === null) {
      const top = topLevel();
      const next = top >= 0 ? bestIn(queues[top]!) : null;
      if (next !== null) {
        remove(next);
        agedDuringSwitch.clear();
        const switchingProcess = lastRan !== null && lastRan !== next;
        if (switchingProcess) switches += 1;
        if (config.contextSwitch > 0 && switchingProcess) {
          cs = { to: next, left: config.contextSwitch };
          p(next).state = 'switching';
          events.push({ kind: 'select', proc: next }, { kind: 'cs', from: lastRan!, to: next });
        } else {
          running = next;
          events.push({ kind: 'select', proc: next });
        }
      } else {
        events.push({ kind: 'idle' });
      }
    }

    // 6. Execute one time unit.
    let cpu: SchedState['cpu'];
    let cpuProc: number | null;
    if (cs) {
      cpu = 'cs';
      cpuProc = cs.to;
      pushSegment('cs', cs.to, t);
      cs.left -= 1;
      if (cs.left === 0) {
        running = cs.to;
        lastRan = cs.to;
        cs = null;
      }
    } else if (running !== null) {
      const x = p(running);
      x.state = 'running';
      x.firstRun ??= t;
      x.remaining -= 1;
      x.quantumUsed += 1;
      lastRan = running;
      cpu = 'run';
      cpuProc = running;
      pushSegment('run', running, t);
    } else {
      cpu = 'idle';
      cpuProc = null;
      pushSegment('idle', null, t);
    }

    snapshot(t, events, cpu, cpuProc, false);
  }
  // Gracefully stop instead of throwing if an extreme input exceeds MAX_TIME.
  const last = steps[steps.length - 1];
  if (last) last.state.truncated = true;
  return steps;
}

export interface ProcResult {
  id: string;
  completion: number;
  turnaround: number;
  waiting: number;
  response: number;
}

export interface Metrics {
  perProcess: ProcResult[];
  avgWaiting: number;
  avgTurnaround: number;
  avgResponse: number;
  makespan: number;
  /** Completed processes per time unit. */
  throughput: number;
  /** Fraction of time spent running processes (context switches and idle excluded). */
  utilization: number;
  contextSwitches: number;
}

export function metrics(trace: Trace<SchedState, StringKey>): Metrics {
  const final = trace[trace.length - 1]!.state;
  const perProcess = final.procs.map((x) => {
    const completion = x.completion ?? final.time;
    const turnaround = Math.max(0, completion - x.arrival);
    // Use actually executed CPU time (burst - remaining) so truncated runs never yield negative wait.
    const executed = x.burst - x.remaining;
    return {
      id: x.id,
      completion,
      turnaround,
      waiting: Math.max(0, turnaround - executed),
      response: x.firstRun !== null ? x.firstRun - x.arrival : turnaround,
    };
  });
  const n = perProcess.length || 1;
  const avg = (f: (r: ProcResult) => number) => perProcess.reduce((s, r) => s + f(r), 0) / n;
  const busy = final.segments
    .filter((s) => s.kind === 'run')
    .reduce((s, g) => s + g.end - g.start, 0);
  const completedCount = final.procs.filter((x) => x.completion !== null).length;
  const makespan = final.time;
  return {
    perProcess,
    avgWaiting: avg((r) => r.waiting),
    avgTurnaround: avg((r) => r.turnaround),
    avgResponse: avg((r) => r.response),
    makespan,
    throughput: makespan > 0 ? completedCount / makespan : 0,
    utilization: makespan > 0 ? busy / makespan : 0,
    contextSwitches: final.switches,
  };
}

/** Run every algorithm on the same processes for the comparison table. */
export function compareAll(input: SchedulerInput): { algorithm: Algorithm; metrics: Metrics }[] {
  return ALGORITHMS.map((algorithm) => ({
    algorithm,
    metrics: metrics(simulate({ ...input, config: { ...input.config, algorithm } })),
  }));
}
