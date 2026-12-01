/*
 * Effective access time with demand paging:
 *   EAT = (1 − p) · ma + p · pft
 * p = page-fault rate per memory access, ma = memory access time, pft = page-fault service time.
 * All times in nanoseconds.
 */

export interface EatInput {
  maNs: number;
  pftNs: number;
  /** One fault every `oneIn` accesses (p = 1 / oneIn). */
  oneIn: number;
  /** Acceptable slowdown relative to ma, in percent. */
  maxSlowdownPct: number;
}

export interface EatResult {
  p: number;
  eatNs: number;
  /** EAT / ma. */
  slowdown: number;
  /** Share of the average access time spent servicing faults. */
  faultShare: number;
  /** Largest p that keeps EAT ≤ ma · (1 + maxSlowdown). Infinity if pft ≤ ma. */
  maxP: number;
  /** 1 / maxP: at most one fault per this many accesses. */
  maxOneIn: number;
}

export function eat(maNs: number, pftNs: number, p: number): number {
  return (1 - p) * maNs + p * pftNs;
}

/** EAT ≤ ma(1 + d)  ⇔  p ≤ ma·d / (pft − ma). */
/** The fault rate the target allows before capping it at 1 (it can exceed 1 when faults are cheap). */
export function uncappedFaultRate(maNs: number, pftNs: number, slowdownFraction: number): number {
  if (pftNs <= maNs) return Infinity;
  return (maNs * slowdownFraction) / (pftNs - maNs);
}

export function maxFaultRate(maNs: number, pftNs: number, slowdownFraction: number): number {
  const raw = uncappedFaultRate(maNs, pftNs, slowdownFraction);
  return Number.isFinite(raw) ? Math.min(1, raw) : raw; // Infinity: any rate meets the target
}

/**
 * The budget as “at most 1 fault per N accesses”: N is rounded up, so that rate never exceeds
 * maxP (rounding to the nearest N could promise up to 1 per access when the real limit is lower).
 */
export function budgetOneIn(maxP: number): number {
  return Math.max(1, Math.ceil(1 / maxP - 1e-9));
}

export function compute(input: EatInput): EatResult {
  const p = 1 / input.oneIn;
  const eatNs = eat(input.maNs, input.pftNs, p);
  const maxP = maxFaultRate(input.maNs, input.pftNs, input.maxSlowdownPct / 100);
  return {
    p,
    eatNs,
    slowdown: eatNs / input.maNs,
    faultShare: (p * input.pftNs) / eatNs,
    maxP,
    maxOneIn: 1 / maxP,
  };
}

/** Points of EAT(p) on a log grid for the chart. */
export function curve(
  maNs: number,
  pftNs: number,
  pMin = 1e-8,
  pMax = 1e-1,
  n = 64,
): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const p = pMin * Math.pow(pMax / pMin, i / n);
    pts.push([p, eat(maNs, pftNs, p)]);
  }
  return pts;
}

/** "8,199.8 ns" → best unit. */
export function splitTime(ns: number): { value: number; unit: 'ns' | 'µs' | 'ms' | 's' } {
  if (ns >= 1e9) return { value: ns / 1e9, unit: 's' };
  if (ns >= 1e6) return { value: ns / 1e6, unit: 'ms' };
  if (ns >= 1e3) return { value: ns / 1e3, unit: 'µs' };
  return { value: ns, unit: 'ns' };
}
