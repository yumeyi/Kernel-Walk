/*
 * Round-Robin quantum trade-off calculator (all processes arrive at t = 0 in index order).
 * Compares Round Robin at quantum `q` against FCFS (q = ∞) and sweeps q across 1..sweepMax
 * to illustrate convoy-effect elimination, context-switch overhead, and non-monotonic turnaround.
 */

export interface QuantumInput {
  bursts: number[];
  quantum: number;
  contextSwitch: number;
}

export interface QuantumSegment {
  kind: 'run' | 'cs';
  proc: number;
  start: number;
  end: number;
}

export interface ProcessOutcome {
  id: string;
  burst: number;
  completion: number;
  turnaround: number;
  waiting: number;
  response: number;
}

export interface ScheduleSummary {
  segments: QuantumSegment[];
  perProcess: ProcessOutcome[];
  avgTurnaround: number;
  avgWaiting: number;
  avgResponse: number;
  totalBurst: number;
  makespan: number;
  switches: number;
  overheadTime: number;
  overheadPct: number;
  utilization: number;
  burstsWithinQuantumPct: number;
}

export interface SweepPoint {
  quantum: number;
  avgTurnaround: number;
  avgResponse: number;
  switches: number;
  utilization: number;
}

export interface QuantumResult {
  bursts: number[];
  quantum: number;
  contextSwitch: number;
  rr: ScheduleSummary;
  fcfs: ScheduleSummary;
  sweep: SweepPoint[];
  bestTurnaroundQ: number;
  isNonMonotonic: boolean;
}

export const LIMITS = {
  minProcs: 2,
  maxProcs: 6,
  burst: [1, 40],
  quantum: [1, 30],
  contextSwitch: [0, 5],
} as const;

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

function sanitizeBursts(raw: readonly number[]): number[] {
  const sliced = raw.slice(0, LIMITS.maxProcs);
  const out = sliced.map((b) => Math.round(clamp(b, LIMITS.burst[0], LIMITS.burst[1])));
  while (out.length < LIMITS.minProcs) out.push(4);
  return out;
}

/** Run RR (or FCFS when quantum === Infinity) with all processes arriving at t = 0. */
export function runRR(
  rawBursts: readonly number[],
  rawQuantum: number,
  rawCs: number,
): ScheduleSummary {
  const bursts = sanitizeBursts(rawBursts);
  const quantum =
    rawQuantum === Infinity
      ? Infinity
      : Math.round(clamp(rawQuantum, LIMITS.quantum[0], LIMITS.quantum[1]));
  const cs = clamp(rawCs, LIMITS.contextSwitch[0], LIMITS.contextSwitch[1]);

  const n = bursts.length;
  const rem = bursts.slice();
  const queue = Array.from({ length: n }, (_, i) => i);
  const firstRun = new Array<number | null>(n).fill(null);
  const completion = new Array<number>(n).fill(0);
  const segments: QuantumSegment[] = [];

  let time = 0;
  let lastRan: number | null = null;
  let switches = 0;

  while (queue.length > 0) {
    const i = queue.shift()!;
    if (lastRan !== null && lastRan !== i) {
      switches += 1;
      if (cs > 0) {
        segments.push({ kind: 'cs', proc: i, start: time, end: time + cs });
        time += cs;
      }
    }
    if (firstRun[i] === null) firstRun[i] = time;

    // A lone remaining runnable process continues without self-preemption.
    const slice = queue.length === 0 ? rem[i]! : Math.min(rem[i]!, quantum);
    const prev = segments[segments.length - 1];
    if (prev && prev.kind === 'run' && prev.proc === i && prev.end === time) {
      prev.end += slice;
    } else {
      segments.push({ kind: 'run', proc: i, start: time, end: time + slice });
    }

    time += slice;
    rem[i]! -= slice;
    lastRan = i;

    if (rem[i]! > 0) queue.push(i);
    else completion[i] = time;
  }

  const perProcess: ProcessOutcome[] = bursts.map((burst, i) => {
    const comp = completion[i]!;
    const turnaround = comp;
    const waiting = Math.max(0, turnaround - burst);
    const response = firstRun[i] ?? 0;
    return { id: `P${i + 1}`, burst, completion: comp, turnaround, waiting, response };
  });

  const avg = (f: (p: ProcessOutcome) => number) =>
    perProcess.reduce((s, p) => s + f(p), 0) / perProcess.length;
  const totalBurst = bursts.reduce((s, b) => s + b, 0);
  const makespan = time;
  const overheadTime = switches * cs;

  return {
    segments,
    perProcess,
    avgTurnaround: avg((p) => p.turnaround),
    avgWaiting: avg((p) => p.waiting),
    avgResponse: avg((p) => p.response),
    totalBurst,
    makespan,
    switches,
    overheadTime,
    overheadPct: makespan > 0 ? (overheadTime / makespan) * 100 : 0,
    utilization: makespan > 0 ? totalBurst / makespan : 1,
    burstsWithinQuantumPct: (bursts.filter((b) => b <= quantum).length / bursts.length) * 100,
  };
}

export function runFCFS(bursts: readonly number[], contextSwitch: number): ScheduleSummary {
  return runRR(bursts, Infinity, contextSwitch);
}

export function compute(input: QuantumInput): QuantumResult {
  const bursts = sanitizeBursts(input.bursts);
  const quantum = Math.round(clamp(input.quantum, LIMITS.quantum[0], LIMITS.quantum[1]));
  const contextSwitch = clamp(
    input.contextSwitch,
    LIMITS.contextSwitch[0],
    LIMITS.contextSwitch[1],
  );

  const rr = runRR(bursts, quantum, contextSwitch);
  const fcfs = runFCFS(bursts, contextSwitch);

  const maxBurst = Math.max(...bursts);
  const sweepMax = Math.max(Math.min(LIMITS.quantum[1], Math.max(10, maxBurst)), quantum);
  const sweep: SweepPoint[] = [];
  for (let q = 1; q <= sweepMax; q++) {
    const s = runRR(bursts, q, contextSwitch);
    sweep.push({
      quantum: q,
      avgTurnaround: s.avgTurnaround,
      avgResponse: s.avgResponse,
      switches: s.switches,
      utilization: s.utilization,
    });
  }

  let bestTurnaroundQ = 1;
  let bestTurnaround = Infinity;
  let hasIncrease = false;
  let hasDecrease = false;
  for (let i = 0; i < sweep.length; i++) {
    const pt = sweep[i]!;
    if (pt.avgTurnaround < bestTurnaround - 1e-9) {
      bestTurnaround = pt.avgTurnaround;
      bestTurnaroundQ = pt.quantum;
    }
    if (i > 0) {
      const diff = pt.avgTurnaround - sweep[i - 1]!.avgTurnaround;
      if (diff > 1e-9) hasIncrease = true;
      else if (diff < -1e-9) hasDecrease = true;
    }
  }

  return {
    bursts,
    quantum,
    contextSwitch,
    rr,
    fcfs,
    sweep,
    bestTurnaroundQ,
    isNonMonotonic: hasIncrease && hasDecrease,
  };
}
