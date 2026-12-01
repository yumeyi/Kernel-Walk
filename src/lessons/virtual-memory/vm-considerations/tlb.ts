/*
 * TLB reach = entries × page size: the amount of memory whose translations the TLB can hold at once.
 * A working set larger than the reach keeps missing; larger pages raise the reach without more entries.
 */

export const LIMITS = {
  entries: [4, 4096],
  workingSetMb: [1, 65_536],
} as const;
export const PAGE_BYTES = [4096, 2 * 1024 * 1024, 1024 * 1024 * 1024] as const;

export interface TlbInput {
  entries: number;
  pageBytes: number;
  workingSetMb: number;
}

export interface TlbResult {
  reachBytes: number;
  workingSetBytes: number;
  /** Fraction of the working set the TLB can cover (capped at 1). */
  coverage: number;
  /** Entries needed to cover the whole working set. */
  entriesNeeded: number;
}

const clamp = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v) : lo));

export function tlbReach(input: TlbInput): TlbResult {
  const entries = clamp(input.entries, LIMITS.entries);
  const pageBytes = PAGE_BYTES.includes(input.pageBytes as never) ? input.pageBytes : PAGE_BYTES[0];
  const ws = clamp(input.workingSetMb, LIMITS.workingSetMb) * 1024 * 1024;
  const reach = entries * pageBytes;
  return {
    reachBytes: reach,
    workingSetBytes: ws,
    coverage: Math.min(1, reach / ws),
    entriesNeeded: Math.ceil(ws / pageBytes),
  };
}

export function formatBytes(n: number): string {
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let v = n;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${Number.isInteger(v) ? v : v.toFixed(1)} ${units[u]}`;
}

/**
 * The covered share as shown: one decimal, but a tiny share keeps two significant digits (and
 * anything below 0.001 % says so) instead of rounding to a red “0%”.
 */
export function coveragePercent(coverage: number, locale: string): string {
  const pct = coverage * 100;
  if (pct > 0 && pct < 0.001) return '< 0.001%';
  const digits =
    pct > 0 && pct < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: 1 };
  return `${pct.toLocaleString(locale, digits)}%`;
}
