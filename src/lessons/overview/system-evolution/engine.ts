import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'batch' | 'multi' | 'timeshare';
export const MODES: Mode[] = ['batch', 'multi', 'timeshare'];

/** A job alternates CPU and I/O bursts, in time units. */
export interface Job {
  name: string;
  bursts: { kind: 'cpu' | 'io'; len: number }[];
}
export interface Input {
  mode: Mode;
  jobs: Job[];
  /** Time-sharing time slice. */
  quantum: number;
}

export type Cell = 'run' | 'ready' | 'io' | 'done';
export interface State {
  t: number;
  running: number | null;
  /** timeline[j][k] = what job j was doing during tick k (only up to the current tick). */
  timeline: Cell[][];
  /** Finish time per job (null while running). */
  finish: (number | null)[];
  /** First tick a job got the CPU (response time), or null. */
  firstRun: (number | null)[];
  busy: number;
  /** Job whose time slice ran out at the end of this tick (time sharing), if any. */
  preempted?: number | null;
  /** True when MAX_TICKS stopped the simulation before all jobs completed. */
  truncated?: boolean;
}

export const LIMITS = { maxTicks: 300, maxQuantum: 8, maxJobs: 4 } as const;

export function normalize(i: Input): Input {
  const q = Math.min(
    LIMITS.maxQuantum,
    Math.max(1, Number.isFinite(i.quantum) ? Math.round(i.quantum) : 1),
  );
  const jobs = i.jobs.slice(0, LIMITS.maxJobs).map((j) => ({
    name: j.name,
    bursts: j.bursts.map((b) => ({
      kind: b.kind,
      len: Math.max(1, Math.min(20, Math.round(b.len))),
    })),
  }));
  return { mode: i.mode, jobs, quantum: q };
}

export const JOBS: Job[] = [
  {
    name: 'A',
    bursts: [
      { kind: 'cpu', len: 3 },
      { kind: 'io', len: 4 },
      { kind: 'cpu', len: 2 },
    ],
  },
  {
    name: 'B',
    bursts: [
      { kind: 'cpu', len: 2 },
      { kind: 'io', len: 3 },
      { kind: 'cpu', len: 3 },
    ],
  },
  {
    name: 'C',
    bursts: [
      { kind: 'cpu', len: 4 },
      { kind: 'io', len: 2 },
      { kind: 'cpu', len: 1 },
    ],
  },
];

/** Run the whole schedule and return one State per tick (plus the initial one at index 0). */
export function run(raw: Input): State[] {
  const { mode, jobs, quantum } = normalize(raw);
  const n = jobs.length;
  const idx = new Array<number>(n).fill(0);
  const left = jobs.map((j) => j.bursts[0]?.len ?? 0);
  const done = jobs.map((j) => j.bursts.length === 0);
  const timeline: Cell[][] = jobs.map(() => []);
  const finish: (number | null)[] = done.map((d) => (d ? 0 : null));
  const firstRun: (number | null)[] = new Array<number | null>(n).fill(null);
  const states: State[] = [];
  const queue: number[] = jobs.flatMap((j, i) => (j.bursts[0]?.kind === 'cpu' ? [i] : []));
  let running: number | null = null;
  let used = 0;
  let busy = 0;
  const kind = (j: number) => jobs[j]!.bursts[idx[j]!]?.kind;
  const snapshot = (t: number, r: number | null): State => ({
    t,
    running: r,
    timeline: timeline.map((row) => [...row]),
    finish: [...finish],
    firstRun: [...firstRun],
    busy,
  });
  states.push(snapshot(0, null));

  const advance = (j: number, t: number) => {
    idx[j]!++;
    const next = jobs[j]!.bursts[idx[j]!];
    if (!next) {
      done[j] = true;
      finish[j] = t;
    } else left[j] = next.len;
  };

  for (let t = 0; t < LIMITS.maxTicks && done.some((d) => !d); t++) {
    let preempted: number | null = null;
    let cur: number | null = running;
    if (mode === 'batch') {
      cur = done.findIndex((d) => !d);
    } else if (cur === null && queue.length) {
      cur = queue.shift()!;
      used = 0;
    }
    const doingCpu: boolean = cur !== null && kind(cur) === 'cpu';
    // draw this tick
    for (let j = 0; j < n; j++) {
      let c: Cell;
      if (done[j]) c = 'done';
      else if (j === cur && doingCpu) c = 'run';
      else if (kind(j) === 'io' && (mode !== 'batch' || j === cur)) c = 'io';
      else c = 'ready';
      timeline[j]!.push(c);
    }
    if (doingCpu && cur !== null) {
      busy++;
      if (firstRun[cur] === null) firstRun[cur] = t;
      left[cur]!--;
      used++;
    }
    // I/O progress (everyone who is in an I/O burst, except the CPU owner handled below in batch)
    const wake: number[] = [];
    for (let j = 0; j < n; j++) {
      if (done[j] || kind(j) !== 'io' || (mode === 'batch' && j !== cur)) continue;
      left[j]!--;
      if (left[j]! === 0) {
        advance(j, t + 1);
        if (!done[j] && mode !== 'batch') wake.push(j);
      }
    }
    // CPU burst end / quantum expiry
    if (mode === 'batch') {
      if (cur !== null && doingCpu && left[cur]! === 0) advance(cur, t + 1);
    } else if (cur !== null && doingCpu) {
      if (left[cur]! === 0) {
        advance(cur, t + 1);
        running = null;
        if (!done[cur] && kind(cur) === 'cpu') queue.push(cur); // consecutive CPU bursts (not used by presets)
      } else if (mode === 'timeshare' && used >= quantum) {
        queue.push(cur);
        running = null;
        preempted = cur;
      } else running = cur;
    } else running = cur !== null && doingCpu ? cur : null;
    queue.push(...wake);
    states.push({ ...snapshot(t + 1, doingCpu ? cur : null), preempted });
  }
  if (done.some((d) => !d) && states.length > 0) {
    states[states.length - 1]!.truncated = true;
  }
  return states;
}

export interface Summary {
  makespan: number;
  utilization: number;
  avgTurnaround: number;
  avgResponse: number;
}

export function summary(i: Input): Summary {
  const last = run(i).at(-1)!;
  const n = last.finish.length || 1;
  const fin = last.finish.map((f) => f ?? last.t);
  const resp = last.firstRun.map((f) => f ?? last.t);
  return {
    makespan: last.t,
    utilization: last.t === 0 ? 0 : last.busy / last.t,
    avgTurnaround: fin.reduce((a, b) => a + b, 0) / n,
    avgResponse: resp.reduce((a, b) => a + b, 0) / n,
  };
}

export function simulate(raw: Input): Trace<State, StringKey> {
  const input = normalize(raw);
  const states = run(input);
  const steps: Step<State, StringKey>[] = [];
  const name = (j: number | null) => (j === null ? '' : input.jobs[j]!.name);
  states.forEach((s, k) => {
    if (k === 0) {
      steps.push({
        state: s,
        narration: { key: `init.${input.mode}` as StringKey, params: { n: input.quantum } },
        marks: ['init'],
      });
      return;
    }
    const prev = states[k - 1]!;
    const finishedNow = s.finish.findIndex((f, j) => f === s.t && prev.finish[j] === null);
    let key: StringKey;
    if (
      finishedNow >= 0 &&
      prev.running !== null &&
      s.running !== null &&
      prev.running !== s.running
    )
      key = 'tick.finishSwitch'; // a switch and a completion in the same step: report both
    else if (
      finishedNow >= 0 &&
      prev.running === finishedNow &&
      prev.preempted === prev.running &&
      s.timeline.some((row, j) => j !== finishedNow && row[s.t - 1] === 'ready')
    )
      // like tick.requeueAhead: the slice ran out, jobs back from I/O were queued after it, and
      // this extra turn was its last one
      key = 'tick.requeueFinish';
    else if (finishedNow >= 0) key = 'tick.finish';
    else if (s.running === null) key = input.mode === 'batch' ? 'tick.idleBatch' : 'tick.idle';
    else if (prev.running !== null && prev.running !== s.running)
      // why the previous job left the CPU: its slice ran out, it had finished, or it started I/O
      key =
        prev.preempted === prev.running
          ? 'tick.switchQuantum'
          : prev.finish[prev.running] !== null
            ? 'tick.switchDone'
            : 'tick.switch';
    else if (prev.running !== null && prev.preempted === prev.running)
      // requeue(j) ran before the I/O completions of the same tick were queued, so the job can be
      // picked again while others already wait for the CPU
      key = s.timeline.some((row, j) => j !== s.running && row[s.t - 1] === 'ready')
        ? 'tick.requeueAhead'
        : 'tick.requeue';
    else key = 'tick.run';
    const markKind =
      key === 'tick.finish' || key === 'tick.requeueFinish'
        ? 'finish'
        : key === 'tick.finishSwitch' ||
            key === 'tick.switch' ||
            key === 'tick.switchQuantum' ||
            key === 'tick.switchDone' ||
            key === 'tick.requeue' ||
            key === 'tick.requeueAhead'
          ? 'switch'
          : key === 'tick.idle' || key === 'tick.idleBatch'
            ? 'idle'
            : 'run';
    // why the previous job left the CPU at the start of this tick (the slice ran out, or it started I/O)
    const sliceRanOut = prev.running !== null && prev.preempted === prev.running;
    const startedIo =
      prev.running !== null &&
      s.running !== prev.running &&
      prev.preempted !== prev.running &&
      prev.finish[prev.running] === null;
    steps.push({
      state: s,
      narration: {
        key,
        params: {
          // each step covers one time unit, from s to t
          s: s.t - 1,
          t: s.t,
          job: name(
            key === 'tick.finish' || key === 'tick.requeueFinish'
              ? finishedNow
              : (s.running ?? (finishedNow >= 0 ? finishedNow : null)),
          ),
          prev: name(prev.running),
          done: name(finishedNow >= 0 ? finishedNow : null),
          q: input.quantum,
          util: Math.round((s.busy * 100) / s.t),
        },
      },
      marks: [
        `${input.mode}-${markKind}`,
        // the slice ran out: requeue(j) put the job back before next_in_queue() picked again
        ...(sliceRanOut ? [`${input.mode}-requeue`] : []),
        // the previous job started I/O (batch has no separate start_io line: its CPU just waits)
        ...(startedIo && input.mode !== 'batch' ? [`${input.mode}-io`] : []),
        ...(key === 'tick.finishSwitch' ? [`${input.mode}-finish`] : []),
      ],
    });
  });
  // The last tick is narrated like any other (Fix16 L-U01-01: a switch or a completion in it was
  // swallowed by the summary); the summary is a separate step on the same state.
  const last = states.at(-1)!;
  if (states.length > 1)
    steps.push({
      state: last,
      narration: {
        key: last.truncated ? 'tick.truncated' : 'tick.end',
        params: { t: last.t, util: Math.round((last.busy * 100) / last.t) },
      },
      marks: [`${input.mode}-end`],
    });
  return steps;
}
