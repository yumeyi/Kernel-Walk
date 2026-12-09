import type { GanttSegment } from '@/components/GanttChart';
import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export const MODES = ['cfs', 'eevdf'] as const;
export type LinuxSchedMode = (typeof MODES)[number];

/** Official Linux kernel sched_prio_to_weight[40] for nice -20..+19 (nice 0 = 1024). */
export const SCHED_PRIO_TO_WEIGHT = [
  88761, 71755, 56483, 46273, 36291, 29154, 23254, 18705, 14949, 11916, 9548, 7620, 6100, 4904,
  3906, 3121, 2501, 1991, 1586, 1277, 1024, 820, 655, 526, 423, 335, 272, 215, 172, 137, 110, 87,
  70, 56, 45, 36, 29, 23, 18, 15,
] as const;

export const LIMITS = {
  minTasks: 2,
  maxTasks: 5,
  nice: [-20, 19],
  arrival: [0, 12],
  slice: [1, 8],
  ticks: [8, 40],
} as const;

export interface CfsTaskSpec {
  id: string;
  nice: number;
  arrival: number;
  /** Requested slice length in ms (used by EEVDF virtual deadline calculation). */
  slice: number;
}

export interface CfsInput {
  mode: LinuxSchedMode;
  tasks: CfsTaskSpec[];
  ticks: number;
}

export interface CfsTaskView {
  id: string;
  index: number;
  nice: number;
  weight: number;
  arrival: number;
  slice: number;
  runnable: boolean;
  running: boolean;
  vruntime: number;
  ve: number;
  vd: number;
  lag: number;
  eligible: boolean;
  runTicks: number;
  targetShare: number;
}

export interface CfsState {
  mode: LinuxSchedMode;
  time: number;
  totalTicks: number;
  /** CFS min_vruntime (or EEVDF virtual clock V). */
  virtualClock: number;
  running: number | null;
  /** Runnable task indices ordered by RB-tree key (CFS: vruntime; EEVDF: vd). */
  rbOrder: number[];
  tasks: CfsTaskView[];
  segments: readonly GanttSegment[];
  done: boolean;
  /** EEVDF mid-slice: the running task keeps the CPU and nothing is picked this tick. */
  kept: boolean;
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

export function niceToWeight(nice: number): number {
  const clamped = Math.round(clamp(nice, LIMITS.nice[0], LIMITS.nice[1]));
  return SCHED_PRIO_TO_WEIGHT[clamped + 20]!;
}

export function sanitizeInput(raw: CfsInput): CfsInput {
  const mode: LinuxSchedMode = raw.mode === 'eevdf' ? 'eevdf' : 'cfs';
  const tasks = raw.tasks.slice(0, LIMITS.maxTasks).map((t, i) => ({
    id: t.id || `P${i + 1}`,
    nice: Math.round(clamp(t.nice, LIMITS.nice[0], LIMITS.nice[1])),
    arrival: Math.round(clamp(t.arrival, LIMITS.arrival[0], LIMITS.arrival[1])),
    slice: Math.round(clamp(t.slice, LIMITS.slice[0], LIMITS.slice[1])),
  }));
  while (tasks.length < LIMITS.minTasks) {
    tasks.push({ id: `P${tasks.length + 1}`, nice: 0, arrival: 0, slice: 3 });
  }
  return {
    mode,
    tasks,
    ticks: Math.round(clamp(raw.ticks, LIMITS.ticks[0], LIMITS.ticks[1])),
  };
}

function pushSeg(
  segs: readonly GanttSegment[],
  kind: GanttSegment['kind'],
  proc: number | null,
  t: number,
): readonly GanttSegment[] {
  const last = segs[segs.length - 1];
  if (last && last.kind === kind && last.proc === proc && last.end === t) {
    return [...segs.slice(0, -1), { ...last, end: t + 1 }];
  }
  return [...segs, { kind, proc, start: t, end: t + 1 }];
}

export function simulate(rawInput: CfsInput): Trace<CfsState, StringKey> {
  const input = sanitizeInput(rawInput);
  const { mode, tasks, ticks } = input;
  const n = tasks.length;
  const weights = tasks.map((t) => niceToWeight(t.nice));

  const runnable = tasks.map(() => false);
  const vruntime = tasks.map(() => 0);
  const ve = tasks.map(() => 0);
  const vd = tasks.map(() => 0);
  const sliceUsed = tasks.map(() => 0);
  const runTicks = tasks.map(() => 0);
  const expectedTicks = tasks.map(() => 0);

  let virtualClock = 0; // CFS min_vruntime / EEVDF virtual clock V
  // EEVDF: the task in the middle of its slice keeps the CPU (Linux 6.6+ only re-picks once the
  // running task's vruntime reaches its deadline, i.e. after it has used its whole slice).
  let current: number | null = null;
  let segments: readonly GanttSegment[] = [];
  const steps: Step<CfsState, StringKey>[] = [];

  const sortedRb = (): number[] => {
    const active: number[] = [];
    for (let i = 0; i < n; i++) {
      if (runnable[i]) active.push(i);
    }
    return active.sort((a, b) => {
      if (mode === 'cfs') {
        return vruntime[a]! - vruntime[b]! || a - b;
      }
      return vd[a]! - vd[b]! || vruntime[a]! - vruntime[b]! || a - b;
    });
  };

  const totalRunnableWeight = () =>
    tasks.reduce((s, _, i) => (runnable[i] ? s + weights[i]! : s), 0);

  /** Runqueue view (virtual clock, tree order, per-task values) at this instant. */
  const view = () => {
    const totalExpected = expectedTicks.reduce((s, v) => s + v, 0);
    const totalWeightAll = weights.reduce((s, w) => s + w, 0);
    return {
      virtualClock,
      rbOrder: sortedRb(),
      tasks: tasks.map((tk, i): CfsTaskView => {
        const w = weights[i]!;
        const lag = runnable[i] ? w * (virtualClock - vruntime[i]!) : 0;
        const eligible = runnable[i]! && vruntime[i]! <= virtualClock + 1e-6;
        return {
          id: tk.id,
          index: i,
          nice: tk.nice,
          weight: w,
          arrival: tk.arrival,
          slice: tk.slice,
          runnable: runnable[i]!,
          running: false,
          vruntime: vruntime[i]!,
          ve: ve[i]!,
          vd: vd[i]!,
          lag,
          eligible,
          runTicks: runTicks[i]!,
          targetShare:
            totalExpected > 0
              ? expectedTicks[i]! / totalExpected
              : totalWeightAll > 0
                ? w / totalWeightAll
                : 0,
        };
      }),
    };
  };

  const snapshot = (
    v: ReturnType<typeof view>,
    time: number,
    running: number | null,
    key: StringKey,
    params: Params,
    marks: string[],
    done: boolean,
    kept = false,
  ) => {
    steps.push({
      state: {
        mode,
        time,
        totalTicks: ticks,
        virtualClock: v.virtualClock,
        running,
        rbOrder: v.rbOrder,
        tasks: v.tasks.map((tk) => (tk.index === running ? { ...tk, running: true } : tk)),
        segments,
        done,
        kept,
      },
      narration: { key, params },
      marks: [...new Set(marks)],
    });
  };

  for (let t = 0; t <= ticks; t++) {
    const marks: string[] = [];
    const wokeNow: string[] = [];

    // The summary comes first: a task arriving at the horizon is treated like one arriving after
    // it (shown as not arrived), so the summary never shows an unexplained arrival (L-U06-02).
    if (t === ticks) {
      snapshot(
        view(),
        t,
        null,
        'step.done',
        { ticks },
        [mode === 'cfs' ? 'cfs-done' : 'eevdf-done'],
        true,
      );
      return steps;
    }

    // 1. Arrivals / wakeups at time t.
    for (let i = 0; i < n; i++) {
      if (tasks[i]!.arrival === t) {
        runnable[i] = true;
        if (mode === 'cfs') {
          vruntime[i] = virtualClock;
          marks.push('cfs-wakeup');
        } else {
          vruntime[i] = virtualClock;
          ve[i] = virtualClock;
          vd[i] = virtualClock + tasks[i]!.slice * (1024 / weights[i]!);
          sliceUsed[i] = 0;
          marks.push('eevdf-wakeup');
        }
        wokeNow.push(tasks[i]!.id);
      }
    }

    const activeWeight = totalRunnableWeight();
    if (activeWeight > 0) {
      for (let i = 0; i < n; i++) {
        if (runnable[i]) expectedTicks[i]! += weights[i]! / activeWeight;
      }
    }

    // 2. Pick next runnable task. The stage shows the runqueue as it was at this decision.
    const pre = view();
    const active = pre.rbOrder;
    let chosen: number | null = null;
    let kept = false;
    if (active.length > 0) {
      if (mode === 'cfs') {
        chosen = active[0]!;
        marks.push('cfs-pick');
      } else if (current !== null && runnable[current] && sliceUsed[current]! > 0) {
        // The previous tick's tick_eevdf() returned 0: no pick this tick.
        chosen = current;
        kept = true;
      } else {
        const eligible = active.filter((i) => vruntime[i]! <= virtualClock + 1e-6);
        marks.push('eevdf-eligible');
        if (eligible.length > 0) {
          chosen = eligible[0]!; // already sorted by earliest vd
        } else {
          // Floating-point safeguard: pick smallest vruntime if rounding missed V.
          chosen = [...active].sort((a, b) => vruntime[a]! - vruntime[b]! || a - b)[0]!;
        }
        marks.push('eevdf-pick');
      }
    }
    current = chosen;

    // 3. Advance 1 ms of CPU execution and update virtual clock(s).
    const chosenVd = chosen !== null ? vd[chosen]! : 0;
    const chosenVr = chosen !== null ? vruntime[chosen]! : 0;
    let used = 0;
    let renewed = false;
    if (chosen !== null) {
      const w = weights[chosen]!;
      const deltaVruntime = 1024 / w;
      vruntime[chosen]! += deltaVruntime;
      runTicks[chosen]! += 1;
      segments = pushSeg(segments, 'run', chosen, t);

      if (mode === 'cfs') {
        marks.push('cfs-vruntime');
        const minV = Math.min(...active.map((i) => vruntime[i]!));
        if (minV > virtualClock) virtualClock = minV;
      } else {
        const wSum = totalRunnableWeight();
        if (wSum > 0) virtualClock += 1024 / wSum;
        marks.push('eevdf-vclock');
        sliceUsed[chosen]! += 1;
        used = sliceUsed[chosen]!;
        marks.push('eevdf-tick');
        // tick_eevdf() takes exactly one of its two exits this tick.
        if (sliceUsed[chosen]! < tasks[chosen]!.slice) {
          marks.push('eevdf-keep');
        } else {
          sliceUsed[chosen] = 0;
          ve[chosen] = vruntime[chosen]!;
          vd[chosen] = ve[chosen]! + tasks[chosen]!.slice * (1024 / w);
          renewed = true;
          marks.push('eevdf-deadline');
        }
      }
    } else {
      segments = pushSeg(segments, 'idle', null, t);
    }

    let key: StringKey = 'step.idle';
    if (chosen !== null && mode === 'cfs') {
      key = wokeNow.length > 0 ? 'step.cfsWake' : 'step.cfs';
    } else if (chosen !== null) {
      if (wokeNow.length > 0)
        key = kept
          ? renewed
            ? 'step.eevdfKeepWakeDone'
            : 'step.eevdfKeepWake'
          : renewed
            ? 'step.eevdfWakeDone'
            : 'step.eevdfWake';
      else if (kept) key = renewed ? 'step.eevdfKeepDone' : 'step.eevdfKeep';
      else key = renewed ? 'step.eevdfPickDone' : 'step.eevdf';
    }
    const params: Params = {
      t,
      task: chosen !== null ? tasks[chosen]!.id : '',
      // only on wake steps: markerKind() treats a present `woke` as a wake marker
      ...(wokeNow.length > 0 ? { woke: wokeNow } : {}),
      vr0: chosenVr.toFixed(2),
      vr: chosen !== null ? vruntime[chosen]!.toFixed(2) : '0',
      vd: chosen !== null ? chosenVd.toFixed(2) : '0',
      // The stage shows the runqueue at the pick (pre); the narration reports the update.
      vclk0: pre.virtualClock.toFixed(2),
      vclk: virtualClock.toFixed(2),
      used,
      slice: chosen !== null ? tasks[chosen]!.slice : 0,
      nvd: chosen !== null ? vd[chosen]!.toFixed(2) : '0',
    };

    snapshot(pre, t, chosen, key, params, marks, false, kept);
  }

  return steps;
}

/** Timeline marker for a step: a task entered (also mid-slice), or the CPU moved to another task. */
export function markerKind(trace: Trace<CfsState, StringKey>, index: number): 'wake' | 'cs' | null {
  const s = trace[index]!;
  if (s.narration.params?.woke) return 'wake';
  const prev = trace[index - 1]?.state;
  if (prev && prev.running !== null && s.state.running !== null && s.state.running !== prev.running)
    return 'cs';
  return null;
}

export interface CfsMetrics {
  totalTicks: number;
  virtualClock: number;
  rows: {
    id: string;
    nice: number;
    weight: number;
    runTicks: number;
    actualShare: number;
    targetShare: number;
    vruntime: number;
  }[];
}

export function metrics(trace: Trace<CfsState, StringKey>): CfsMetrics {
  const final = trace[trace.length - 1]!.state;
  const totalRun = final.tasks.reduce((s, tk) => s + tk.runTicks, 0) || 1;
  return {
    totalTicks: final.totalTicks,
    virtualClock: final.virtualClock,
    rows: final.tasks.map((tk) => ({
      id: tk.id,
      nice: tk.nice,
      weight: tk.weight,
      runTicks: tk.runTicks,
      actualShare: tk.runTicks / totalRun,
      targetShare: tk.targetShare,
      vruntime: tk.vruntime,
    })),
  };
}
