/*
 * Spin or sleep? Costs are CPU time wasted by the waiting thread, in µs per contended acquire.
 *  - spin:   keep the CPU and poll until the lock is free: cost = time until it is free.
 *            If the holder is not running (preempted, or there is only one CPU) the lock cannot be
 *            released while we spin: we burn the rest of our time slice.
 *  - block:  sleep and be woken: two context switches (out and back in), 2·c, regardless of the wait.
 *  - hybrid: spin for T = 2c (the break-even point), then block (adaptive / spin-then-block mutex).
 *            Worst case 4c versus an optimal 2c: never more than twice the best possible choice.
 */

export const TIMESLICE_US = 4000;

export interface LockInput {
  /** Time until the holder releases the lock, in µs (if the holder keeps running). */
  waitUs: number;
  /** Cost of one context switch in µs. */
  switchUs: number;
  /** The holder is running on another CPU. */
  holderRunning: boolean;
}

export const RANGES = {
  waitUs: [0.05, 10_000],
  switchUs: [0.2, 50],
} as const;

export interface LockCosts {
  /** Wait actually experienced when spinning. */
  effectiveWait: number;
  spin: number;
  block: number;
  hybrid: number;
  optimal: number;
  best: 'spin' | 'block';
  /** Spin up to this long before sleeping. */
  threshold: number;
  /** hybrid / optimal (between 1 and 2). */
  hybridRatio: number;
}

const finite = (v: number, lo: number, hi: number, d: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : d));

export function normalize(i: LockInput): LockInput {
  return {
    waitUs: finite(i.waitUs, RANGES.waitUs[0], RANGES.waitUs[1], 1),
    switchUs: finite(i.switchUs, RANGES.switchUs[0], RANGES.switchUs[1], 2),
    holderRunning: !!i.holderRunning,
  };
}

export function spinCost(waitUs: number, holderRunning: boolean): number {
  return holderRunning ? waitUs : Math.max(waitUs, TIMESLICE_US);
}

export function costs(raw: LockInput): LockCosts {
  const { waitUs, switchUs, holderRunning } = normalize(raw);
  const block = 2 * switchUs;
  const threshold = block;
  const effectiveWait = spinCost(waitUs, holderRunning);
  const hybrid = effectiveWait <= threshold ? effectiveWait : threshold + block;
  const optimal = Math.min(effectiveWait, block);
  return {
    effectiveWait,
    spin: effectiveWait,
    block,
    hybrid,
    optimal,
    best: effectiveWait <= block ? 'spin' : 'block',
    threshold,
    hybridRatio: hybrid / optimal,
  };
}

/** Points of the three cost curves over wait times (log-spaced). */
export function curves(raw: LockInput, n = 60) {
  const input = normalize(raw);
  const [lo, hi] = RANGES.waitUs;
  const xs = Array.from({ length: n }, (_, i) => lo * Math.pow(hi / lo, i / (n - 1)));
  const at = (x: number) => costs({ ...input, waitUs: x });
  return {
    spin: xs.map((x) => [x, at(x).spin] as const),
    block: xs.map((x) => [x, at(x).block] as const),
    hybrid: xs.map((x) => [x, at(x).hybrid] as const),
  };
}
