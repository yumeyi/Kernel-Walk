import type { GanttSegment } from '@/components/GanttChart';
import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export const MODES = ['rm', 'edf'] as const;
export type RtMode = (typeof MODES)[number];

export const LIMITS = {
  minTasks: 2,
  maxTasks: 4,
  period: [2, 24],
  exec: [1, 12],
  maxHorizon: 80,
  interruptUs: [1, 50],
  dispatchUs: [1, 50],
} as const;

export interface RtTaskSpec {
  id: string;
  period: number;
  exec: number;
}

export interface RtInput {
  mode: RtMode;
  tasks: RtTaskSpec[];
  interruptLatencyUs: number;
  dispatchLatencyUs: number;
}

export interface DeadlineMiss {
  task: number;
  time: number;
}

export interface RtJobView {
  id: string;
  index: number;
  period: number;
  exec: number;
  remaining: number;
  deadline: number | null;
  active: boolean;
  running: boolean;
  missedCount: number;
}

export interface RtState {
  mode: RtMode;
  time: number;
  horizon: number;
  hyperperiodCapped: boolean;
  utilization: number;
  rmBound: number;
  running: number | null;
  tasks: RtJobView[];
  segments: readonly GanttSegment[];
  misses: readonly DeadlineMiss[];
  preemptions: number;
  eventLatencyUs: number;
  done: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number): number => (a === 0 || b === 0 ? 0 : (a / gcd(a, b)) * b);

/** Whether some job missed its deadline at this step (not just earlier in the run). */
export function missedAt(trace: Trace<RtState, StringKey>, index: number): boolean {
  const before = index > 0 ? trace[index - 1]!.state.misses.length : 0;
  return trace[index]!.state.misses.length > before;
}

export function rmBound(n: number): number {
  if (n <= 0) return 1;
  return n * (Math.pow(2, 1 / n) - 1);
}

/**
 * What the utilization test says about a task set: over 1 it is overloaded under any policy;
 * EDF schedules every set with U ≤ 1; RM is guaranteed only up to the Liu–Layland bound, and above
 * it the test cannot tell. One function for the banner and the closing narration.
 */
export function schedulability(
  mode: RtMode,
  util: number,
  bound: number,
): 'overloaded' | 'guaranteed' | 'unknown' {
  if (util > 1 + 1e-9) return 'overloaded';
  if (mode === 'edf') return 'guaranteed';
  return util <= bound + 1e-9 ? 'guaranteed' : 'unknown';
}

export function utilization(tasks: readonly RtTaskSpec[]): number {
  return tasks.reduce((s, t) => s + t.exec / Math.max(t.period, 1), 0);
}

export function computeHyperperiod(tasks: readonly RtTaskSpec[]): {
  horizon: number;
  capped: boolean;
} {
  let h = 1;
  for (const t of tasks) {
    h = lcm(h, Math.max(1, Math.round(t.period)));
    if (h > LIMITS.maxHorizon) {
      return { horizon: LIMITS.maxHorizon, capped: true };
    }
  }
  return { horizon: Math.max(2, h), capped: false };
}

export function sanitizeInput(raw: RtInput): RtInput {
  const mode: RtMode = raw.mode === 'edf' ? 'edf' : 'rm';
  const tasks = raw.tasks.slice(0, LIMITS.maxTasks).map((t, i) => {
    const period = Math.round(clamp(t.period, LIMITS.period[0], LIMITS.period[1]));
    const exec = Math.round(clamp(t.exec, LIMITS.exec[0], Math.min(LIMITS.exec[1], period)));
    return { id: t.id || `T${i + 1}`, period, exec };
  });
  while (tasks.length < LIMITS.minTasks) {
    tasks.push({ id: `T${tasks.length + 1}`, period: 8, exec: 2 });
  }
  return {
    mode,
    tasks,
    interruptLatencyUs: Math.round(
      clamp(raw.interruptLatencyUs, LIMITS.interruptUs[0], LIMITS.interruptUs[1]),
    ),
    dispatchLatencyUs: Math.round(
      clamp(raw.dispatchLatencyUs, LIMITS.dispatchUs[0], LIMITS.dispatchUs[1]),
    ),
  };
}

function pushSeg(
  segs: readonly GanttSegment[],
  kind: GanttSegment['kind'],
  proc: number | null,
  t: number,
  /** A new job of `proc` starts at `t`: begin a new block even if the same task ran at t − 1. */
  newJob = false,
): readonly GanttSegment[] {
  const last = segs[segs.length - 1];
  if (!newJob && last && last.kind === kind && last.proc === proc && last.end === t) {
    return [...segs.slice(0, -1), { ...last, end: t + 1 }];
  }
  return [...segs, { kind, proc, start: t, end: t + 1 }];
}

export function simulate(rawInput: RtInput): Trace<RtState, StringKey> {
  const input = sanitizeInput(rawInput);
  const { mode, tasks, interruptLatencyUs, dispatchLatencyUs } = input;
  const { horizon, capped } = computeHyperperiod(tasks);
  const util = utilization(tasks);
  const bound = rmBound(tasks.length);
  const eventLatencyUs = interruptLatencyUs + dispatchLatencyUs;

  const rem = tasks.map(() => 0);
  const deadline = tasks.map<number | null>(() => null);
  const missedCount = tasks.map(() => 0);
  let misses: readonly DeadlineMiss[] = [];
  let segments: readonly GanttSegment[] = [];
  let running: number | null = null;
  let preemptions = 0;

  const steps: Step<RtState, StringKey>[] = [];

  const snapshot = (
    time: number,
    runTask: number | null,
    key: StringKey,
    params: Params,
    marks: string[],
    done: boolean,
  ) => {
    steps.push({
      state: {
        mode,
        time,
        horizon,
        hyperperiodCapped: capped,
        utilization: util,
        rmBound: bound,
        running: runTask,
        tasks: tasks.map((tk, i) => ({
          id: tk.id,
          index: i,
          period: tk.period,
          exec: tk.exec,
          remaining: rem[i]!,
          deadline: deadline[i]!,
          active: rem[i]! > 0,
          running: runTask === i,
          missedCount: missedCount[i]!,
        })),
        segments,
        misses,
        preemptions,
        eventLatencyUs,
        done,
      },
      narration: { key, params },
      marks: [...new Set(marks)],
    });
  };

  for (let t = 0; t <= horizon; t++) {
    const marks: string[] = [];
    const missedNow: string[] = [];
    const releasedNow: string[] = [];

    // 1. Check completion from previous tick.
    if (running !== null && rem[running]! === 0) {
      running = null;
    }

    // 2. Check deadline misses at t (any unfinished job whose deadline <= t).
    for (let i = 0; i < tasks.length; i++) {
      if (rem[i]! > 0 && deadline[i]! <= t) {
        missedCount[i]! += 1;
        misses = [...misses, { task: i, time: t }];
        missedNow.push(tasks[i]!.id);
        rem[i] = 0;
        if (running === i) running = null;
        marks.push('miss');
      }
    }

    if (t === horizon) {
      snapshot(
        t,
        null,
        // a miss at the horizon itself is told first (L-U06-04)
        missedNow.length > 0
          ? capped
            ? 'step.doneMissCappedNow'
            : 'step.doneMissNow'
          : misses.length > 0
            ? capped
              ? 'step.doneMissCapped'
              : 'step.doneMiss'
            : capped
              ? schedulability(mode, util, bound) === 'guaranteed'
                ? 'step.doneOkCappedSafe'
                : 'step.doneOkCapped'
              : 'step.doneOk',
        { horizon, n: misses.length, ...(missedNow.length > 0 ? { missed: missedNow } : {}) },
        [...marks, 'done'],
        true,
      );
      return steps;
    }

    // 3. Release periodic jobs at t % period === 0.
    for (let i = 0; i < tasks.length; i++) {
      const tk = tasks[i]!;
      if (t % tk.period === 0) {
        rem[i] = tk.exec;
        deadline[i] = t + tk.period;
        releasedNow.push(tk.id);
        marks.push('release');
      }
    }

    // 4. Pick highest-priority ready job under RM or EDF.
    const ready: number[] = [];
    for (let i = 0; i < tasks.length; i++) {
      if (rem[i]! > 0) ready.push(i);
    }

    let chosen: number | null = null;
    if (ready.length > 0) {
      chosen = ready.reduce((best, i) => {
        const keyBest = mode === 'rm' ? tasks[best]!.period : deadline[best]!;
        const keyI = mode === 'rm' ? tasks[i]!.period : deadline[i]!;
        if (keyI !== keyBest) return keyI < keyBest ? i : best;
        // A tie never preempts: the running job keeps the CPU, as Linux does (SCHED_FIFO and
        // SCHED_DEADLINE). Otherwise the lower task index wins.
        if (i === running) return i;
        if (best === running) return best;
        return i < best ? i : best;
      });
      marks.push(mode === 'rm' ? 'rm-pick' : 'edf-pick');
    }

    let preemptedTask: string | null = null;
    if (running !== null && chosen !== null && chosen !== running && rem[running]! > 0) {
      preemptions += 1;
      preemptedTask = tasks[running]!.id;
      marks.push('preempt');
    }
    running = chosen;

    // 5. Execute 1 tick.
    if (running !== null) {
      rem[running]! -= 1;
      // A job released at t is a different job from the one that ran (or was dropped) at t − 1:
      // cut the block so the timeline shows where one job ends and the next begins.
      segments = pushSeg(segments, 'run', running, t, t % tasks[running]!.period === 0);
    } else {
      segments = pushSeg(segments, 'idle', null, t);
      marks.push('idle');
    }

    let key: StringKey = running === null ? 'step.idle' : 'step.run';
    const params: Params = {
      t,
      task: running !== null ? tasks[running]!.id : '',
    };
    if (missedNow.length > 0) {
      params.missed = missedNow;
      // The same tick also releases new jobs and picks one: say so, as the marks show.
      if (releasedNow.length > 0 && running !== null) {
        key = 'step.missRelease';
        params.released = releasedNow;
      } else {
        key = 'step.miss';
      }
    } else if (preemptedTask) {
      key = 'step.preempt';
      params.old = preemptedTask;
      params.new = tasks[running!]!.id;
    } else if (releasedNow.length > 0 && running !== null) {
      key = 'step.release';
      params.released = releasedNow;
      params.task = tasks[running]!.id;
    }

    snapshot(t, running, key, params, marks, false);
  }

  return steps;
}

export interface RtMetrics {
  horizon: number;
  utilization: number;
  rmBound: number;
  misses: number;
  preemptions: number;
  eventLatencyUs: number;
}

export function metrics(trace: Trace<RtState, StringKey>): RtMetrics {
  const final = trace[trace.length - 1]!.state;
  return {
    horizon: final.horizon,
    utilization: final.utilization,
    rmBound: final.rmBound,
    misses: final.misses.length,
    preemptions: final.preemptions,
    eventLatencyUs: final.eventLatencyUs,
  };
}
