/*
 * Access time of a hard disk request:
 *   random:     seek + rotational latency + controller overhead + transfer
 *   sequential: controller overhead + transfer   (the head is already on the right track and the next
 *               sector is arriving; a track-to-track seek per track is ignored for simplicity)
 * Average rotational latency is half a revolution: 0.5 · 60000 / RPM ms.
 * Transfer time uses the sustained media rate: size / rate.
 */

export type Pattern = 'random' | 'sequential';

export interface HddInput {
  rpm: number;
  /** Average seek time in ms. */
  seekMs: number;
  /** Sustained media transfer rate in MB/s. */
  mbps: number;
  /** Request size in KB. */
  sizeKb: number;
  /** Controller and command overhead in ms. */
  overheadMs: number;
  pattern: Pattern;
}

export const LIMITS = {
  rpm: [3600, 15000],
  seekMs: [0.5, 20],
  mbps: [20, 300],
  sizeKb: [0.5, 1_048_576],
  overheadMs: [0, 2],
} as const;

/** The chart's size axis covers every request size the input allows (Fix16 L-U17-06). */
export const CHART_KB = LIMITS.sizeKb;

/**
 * The share of time spent moving data, as shown: below 0.1% it reads "< 0.1%", not a "0%" that
 * contradicts the nonzero transfer time beside it (Fix16 L-U17-05).
 */
export function formatEfficiency(efficiency: number, locale: string): string {
  if (efficiency > 0 && efficiency < 0.0005) return '< 0.1%';
  return `${(efficiency * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%`;
}

export interface HddResult {
  rotationMs: number;
  rotLatencyMs: number;
  seekMs: number;
  overheadMs: number;
  transferMs: number;
  accessMs: number;
  /** Delivered MB/s for this request pattern. */
  throughputMBs: number;
  /** Requests per second if all requests look like this. */
  iops: number;
  /** Fraction of the access time spent actually moving data. */
  efficiency: number;
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

export function normalize(i: HddInput): HddInput {
  return {
    rpm: clamp(i.rpm, LIMITS.rpm),
    seekMs: clamp(i.seekMs, LIMITS.seekMs),
    mbps: clamp(i.mbps, LIMITS.mbps),
    sizeKb: clamp(i.sizeKb, LIMITS.sizeKb),
    overheadMs: clamp(i.overheadMs, LIMITS.overheadMs),
    pattern: i.pattern === 'sequential' ? 'sequential' : 'random',
  };
}

export function compute(raw: HddInput): HddResult {
  const i = normalize(raw);
  const rotationMs = 60000 / i.rpm;
  const rotLatencyMs = i.pattern === 'random' ? rotationMs / 2 : 0;
  const seekMs = i.pattern === 'random' ? i.seekMs : 0;
  const transferMs = (i.sizeKb / 1024 / i.mbps) * 1000;
  const accessMs = seekMs + rotLatencyMs + i.overheadMs + transferMs;
  return {
    rotationMs,
    rotLatencyMs,
    seekMs,
    overheadMs: i.overheadMs,
    transferMs,
    accessMs,
    throughputMBs: i.sizeKb / 1024 / (accessMs / 1000),
    iops: 1000 / accessMs,
    efficiency: transferMs / accessMs,
  };
}

/** Throughput (MB/s) against request size on a log grid, for the chart. */
export function curve(raw: HddInput, n = 48): [number, number][] {
  const i = normalize(raw);
  const [lo, hi] = CHART_KB;
  const pts: [number, number][] = [];
  for (let k = 0; k <= n; k++) {
    const kb = lo * Math.pow(hi / lo, k / n);
    pts.push([kb, compute({ ...i, sizeKb: kb }).throughputMBs]);
  }
  return pts;
}

/**
 * Request size at which the current access pattern reaches `fraction` of the media rate, or Infinity
 * when there is no positioning cost at all (then every size already runs at the media rate: 0).
 */
export function sizeForEfficiency(raw: HddInput, fraction: number): number {
  const i = normalize(raw);
  const f = Math.min(0.99, Math.max(0.01, fraction));
  const r = compute({ ...i, sizeKb: LIMITS.sizeKb[0] });
  const positioningMs = r.seekMs + r.rotLatencyMs + r.overheadMs;
  if (positioningMs === 0) return 0;
  // transfer = f · (positioning + transfer)  ⇒  transfer = f/(1−f) · positioning
  const transferMs = (f / (1 - f)) * positioningMs;
  return (transferMs / 1000) * i.mbps * 1024;
}
