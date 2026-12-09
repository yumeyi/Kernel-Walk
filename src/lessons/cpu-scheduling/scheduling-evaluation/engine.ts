/*
 * Algorithm evaluation calculator:
 *  1. Queueing models & Little's law: n = λ × W, M/M/1 utilization ρ = λ/μ & wait times.
 *  2. Deterministic modeling: exact AWT / ATAT comparison of FCFS, SJF, and RR on a given burst list.
 */

export const MODES = ['queueing', 'deterministic'] as const;
export type EvalMode = (typeof MODES)[number];

export const LIMITS = {
  // Minimums are multiples of the sliders' steps (0.5 and 0.1), so the sliders reach whole values.
  lambda: [0.5, 20],
  waitSec: [0.1, 10],
  mu: [0.5, 25],
  minProcs: 3,
  maxProcs: 6,
  burst: [1, 40],
  quantum: [1, 20],
} as const;

export interface QueueingInput {
  lambda: number;
  waitSec: number;
  mu: number;
}

export interface QueueingResult {
  lambda: number;
  waitSec: number;
  mu: number;
  littleN: number;
  rho: number;
  stable: boolean;
  wSys: number;
  wQueue: number;
  lSys: number;
  lQueue: number;
  curve: readonly (readonly [number, number])[];
}

export interface DeterministicInput {
  bursts: number[];
  quantum: number;
}

export interface AlgoOutcome {
  algorithm: 'fcfs' | 'sjf' | 'rr';
  avgWaiting: number;
  avgTurnaround: number;
  perProcess: { id: string; burst: number; waiting: number; turnaround: number }[];
}

export interface DeterministicResult {
  bursts: number[];
  quantum: number;
  fcfs: AlgoOutcome;
  sjf: AlgoOutcome;
  rr: AlgoOutcome;
  /** Every policy with the lowest average waiting time (ties are all listed, FCFS first). */
  bestPolicies: ('fcfs' | 'sjf' | 'rr')[];
}

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

export function computeQueueing(raw: QueueingInput): QueueingResult {
  const lambda = clamp(raw.lambda, LIMITS.lambda[0], LIMITS.lambda[1]);
  const waitSec = clamp(raw.waitSec, LIMITS.waitSec[0], LIMITS.waitSec[1]);
  const mu = clamp(raw.mu, LIMITS.mu[0], LIMITS.mu[1]);

  const littleN = lambda * waitSec;
  const rho = lambda / mu;
  const stable = lambda < mu;
  const wSys = stable ? 1 / (mu - lambda) : Infinity;
  const wQueue = stable ? rho / (mu - lambda) : Infinity;
  const lSys = stable ? lambda * wSys : Infinity;
  const lQueue = stable ? lambda * wQueue : Infinity;

  const curve: [number, number][] = [];
  // start at λ when it is below the usual start, so the marker sits on the curve (L-U08-09)
  const lo = Math.min(Math.max(0.05, 0.05 * mu), lambda);
  const hi = stable ? Math.max(0.95 * mu, Math.min(lambda, 0.995 * mu)) : 0.95 * mu;
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const l = lo + ((hi - lo) * i) / steps;
    curve.push([l, 1 / (mu - l)]);
  }

  return { lambda, waitSec, mu, littleN, rho, stable, wSys, wQueue, lSys, lQueue, curve };
}

function runOrder(
  bursts: readonly number[],
  order: readonly number[],
  algo: 'fcfs' | 'sjf',
): AlgoOutcome {
  const n = bursts.length;
  const waiting = new Array<number>(n).fill(0);
  const turnaround = new Array<number>(n).fill(0);
  let t = 0;
  for (const idx of order) {
    waiting[idx] = t;
    t += bursts[idx]!;
    turnaround[idx] = t;
  }
  const perProcess = bursts.map((b, i) => ({
    id: `P${i + 1}`,
    burst: b,
    waiting: waiting[i]!,
    turnaround: turnaround[i]!,
  }));
  return {
    algorithm: algo,
    avgWaiting: perProcess.reduce((s, p) => s + p.waiting, 0) / n,
    avgTurnaround: perProcess.reduce((s, p) => s + p.turnaround, 0) / n,
    perProcess,
  };
}

export function computeDeterministic(raw: DeterministicInput): DeterministicResult {
  const sliced = raw.bursts
    .slice(0, LIMITS.maxProcs)
    .map((b) => Math.round(clamp(b, LIMITS.burst[0], LIMITS.burst[1])));
  while (sliced.length < LIMITS.minProcs) sliced.push(5);
  const quantum = Math.round(clamp(raw.quantum, LIMITS.quantum[0], LIMITS.quantum[1]));
  const n = sliced.length;

  const fcfsOrder = Array.from({ length: n }, (_, i) => i);
  const sjfOrder = [...fcfsOrder].sort((a, b) => sliced[a]! - sliced[b]! || a - b);
  const fcfs = runOrder(sliced, fcfsOrder, 'fcfs');
  const sjf = runOrder(sliced, sjfOrder, 'sjf');

  // Round Robin with all arrivals at t = 0.
  const rem = sliced.slice();
  const q = [...fcfsOrder];
  const comp = new Array<number>(n).fill(0);
  let t = 0;
  while (q.length > 0) {
    const i = q.shift()!;
    const slice = q.length === 0 ? rem[i]! : Math.min(rem[i]!, quantum);
    t += slice;
    rem[i]! -= slice;
    if (rem[i]! > 0) q.push(i);
    else comp[i] = t;
  }
  const rrPer = sliced.map((b, i) => ({
    id: `P${i + 1}`,
    burst: b,
    turnaround: comp[i]!,
    waiting: Math.max(0, comp[i]! - b),
  }));
  const rr: AlgoOutcome = {
    algorithm: 'rr',
    avgWaiting: rrPer.reduce((s, p) => s + p.waiting, 0) / n,
    avgTurnaround: rrPer.reduce((s, p) => s + p.turnaround, 0) / n,
    perProcess: rrPer,
  };

  const policies = [fcfs, sjf, rr];
  const lowest = Math.min(...policies.map((p) => p.avgWaiting));

  return {
    bursts: sliced,
    quantum,
    fcfs,
    sjf,
    rr,
    bestPolicies: policies.filter((p) => p.avgWaiting - lowest < 1e-9).map((p) => p.algorithm),
  };
}

/** Axis ticks from 0 in steps of 1, 2 or 5 × 10ⁿ, up to the first tick ≥ `max` when `cover`. */
export function niceTicks(max: number, count = 5, cover = false): number[] {
  if (!(max > 0) || !Number.isFinite(max)) return [0];
  const raw = max / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw - 1e-12)!;
  const out: number[] = [];
  for (let i = 0; i * step <= max + step * 1e-9; i++) out.push(Number((i * step).toPrecision(12)));
  if (cover && out[out.length - 1]! < max - step * 1e-9) {
    out.push(Number((out.length * step).toPrecision(12)));
  }
  return out;
}
