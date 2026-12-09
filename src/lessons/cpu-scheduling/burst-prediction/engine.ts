/*
 * Exponential averaging (EWMA) for predicting the next CPU burst length in SJF/SRTF:
 *   τₙ₊₁ = α · tₙ + (1 − α) · τₙ
 */

export interface BurstInput {
  alpha: number;
  tau0: number;
  bursts: number[];
}

export interface BurstStepRow {
  n: number;
  actual: number;
  predicted: number;
  error: number;
  absError: number;
  nextTau: number;
}

export interface WeightTerm {
  kind: 'tau0' | 'burst';
  index: number;
  weight: number;
  value: number;
  contribution: number;
}

export interface BurstResult {
  alpha: number;
  tau0: number;
  bursts: number[];
  /** Predicted sequence [τ₀, τ₁, ..., τₖ] of length bursts.length + 1. */
  taus: number[];
  rows: BurstStepRow[];
  weights: WeightTerm[];
  nextForecast: number;
  mae: number;
  rmse: number;
  halfLife: number;
}

export const LIMITS = {
  alpha: [0, 1],
  tau0: [1, 50],
  minBursts: 2,
  maxBursts: 12,
  burst: [1, 50],
} as const;

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

function sanitizeBursts(raw: readonly number[]): number[] {
  const out = raw
    .slice(0, LIMITS.maxBursts)
    .map((b) => Math.round(clamp(b, LIMITS.burst[0], LIMITS.burst[1])));
  while (out.length < LIMITS.minBursts) out.push(6);
  return out;
}

export function compute(input: BurstInput): BurstResult {
  // α is used as shown (4 decimals), so the substituted formula, the half-life and the code
  // highlight all describe the same weight (L-U07-09)
  const alpha = Math.round(clamp(input.alpha, LIMITS.alpha[0], LIMITS.alpha[1]) * 1e4) / 1e4;
  const tau0 = clamp(input.tau0, LIMITS.tau0[0], LIMITS.tau0[1]);
  const bursts = sanitizeBursts(input.bursts);

  const taus: number[] = [tau0];
  const rows: BurstStepRow[] = [];

  for (let n = 0; n < bursts.length; n++) {
    const actual = bursts[n]!;
    const predicted = taus[n]!;
    const nextTau = alpha * actual + (1 - alpha) * predicted;
    const error = actual - predicted;
    taus.push(nextTau);
    rows.push({
      n,
      actual,
      predicted,
      error,
      absError: Math.abs(error),
      nextTau,
    });
  }

  const k = bursts.length;
  const tau0Weight = Math.pow(1 - alpha, k);
  const weights: WeightTerm[] = [
    {
      kind: 'tau0',
      index: 0,
      weight: tau0Weight,
      value: tau0,
      contribution: tau0Weight * tau0,
    },
    ...bursts.map((val, n) => {
      const age = k - 1 - n;
      const weight = alpha * Math.pow(1 - alpha, age);
      return {
        kind: 'burst' as const,
        index: n,
        weight,
        value: val,
        contribution: weight * val,
      };
    }),
  ];

  const mae = rows.reduce((s, r) => s + r.absError, 0) / k;
  const rmse = Math.sqrt(rows.reduce((s, r) => s + r.error * r.error, 0) / k);
  const halfLife = alpha === 0 ? Infinity : alpha === 1 ? 0 : Math.log(0.5) / Math.log(1 - alpha);

  return {
    alpha,
    tau0,
    bursts,
    taus,
    rows,
    weights,
    nextForecast: taus[k]!,
    mae,
    rmse,
    halfLife,
  };
}

export function activeMarks(alpha: number): string[] {
  if (alpha === 0) return ['alpha-zero', 'loop'];
  if (alpha === 1) return ['alpha-one', 'loop'];
  return ['ewma-step', 'loop'];
}
