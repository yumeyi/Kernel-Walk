/*
 * Amdahl's law: with a fraction `s` of the work that must run serially and N cores,
 *   speedup(N) = 1 / (s + (1 − s) / N)
 * Gustafson's view keeps the run time fixed and grows the problem instead:
 *   scaled(N) = N − s · (N − 1)
 */

export interface AmdahlInput {
  /** Serial fraction in percent, 0–100. */
  serialPct: number;
  cores: number;
}

export interface AmdahlResult {
  s: number;
  cores: number;
  speedup: number;
  /** speedup / cores, in [0, 1]. */
  efficiency: number;
  /** Upper bound 1/s as cores → ∞ (Infinity when s = 0). */
  limit: number;
  /** Run time relative to one core (= 1 / speedup). */
  timeFrac: number;
  gustafson: number;
  /** Cores needed to reach 90% of the limit; Infinity when s = 0. */
  coresFor90: number;
}

export const LIMITS = { cores: [1, 1024], serialPct: [0, 100] } as const;

const clamp = (v: number, lo: number, hi: number) =>
  Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo;

export function speedup(s: number, n: number): number {
  return 1 / (s + (1 - s) / n);
}

export function compute(input: AmdahlInput): AmdahlResult {
  const s = clamp(input.serialPct, 0, 100) / 100;
  const cores = Math.round(clamp(input.cores, LIMITS.cores[0], LIMITS.cores[1]));
  const sp = speedup(s, cores);
  return {
    s,
    cores,
    speedup: sp,
    efficiency: sp / cores,
    limit: s === 0 ? Infinity : 1 / s,
    timeFrac: 1 / sp,
    gustafson: cores - s * (cores - 1),
    // With s near 1 the formula drops below 1 core (0 at s = 1), but one core is always needed.
    // Rounded to 9 digits so that exact answers (s = 7.5 % → 111) do not ceil up through float noise.
    coresFor90: s === 0 ? Infinity : Math.max(1, Number(((9 * (1 - s)) / s).toFixed(9))),
  };
}

/** Core counts spaced evenly on a log axis (about 4 per doubling), always including 1 and 1024. */
export function coreSamples(): number[] {
  const out = new Set<number>();
  for (let k = 0; k <= 40; k++) out.add(Math.round(Math.pow(2, k / 4)));
  return [...out].sort((a, b) => a - b);
}

export function curves(s: number) {
  const ns = coreSamples();
  return {
    amdahl: ns.map((n) => [n, speedup(s, n)] as const),
    gustafson: ns.map((n) => [n, n - s * (n - 1)] as const),
    ideal: ns.map((n) => [n, n] as const),
  };
}

export interface Lane {
  core: number;
  /** All widths are percentages of the single-core run time (so the bars shrink as cores are added). */
  idleStart: number;
  serial: number;
  parallel: number;
}

/** One lane per drawn core (at most `maxLanes`): core 0 runs the serial part, the others wait for it. */
export function timeline(input: AmdahlInput, maxLanes = 8): Lane[] {
  const r = compute(input);
  const lanes = Math.min(r.cores, maxLanes);
  return Array.from({ length: lanes }, (_, core) => ({
    core,
    idleStart: core === 0 ? 0 : r.s * 100,
    serial: core === 0 ? r.s * 100 : 0,
    parallel: ((1 - r.s) / r.cores) * 100,
  }));
}
