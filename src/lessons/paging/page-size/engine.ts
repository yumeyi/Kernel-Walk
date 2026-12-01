/*
 * Page size trade-offs. For a virtual-address width v, physical-address width m, page size
 * P = 2^k bytes and page-table entry size e bytes:
 *   offset bits d = k, page-number bits = v − k, frame-number bits = m − k
 *   pages = 2^(v−k), frames = 2^(m−k), flat page table = pages · e bytes
 * For a process of s bytes ≥ P the average overhead is  s·e/P (table) + P/2 (last-page waste),
 * minimized at P = √(2·s·e). If the page is larger than the whole process there is exactly one
 * page: one entry and P − s bytes wasted (the textbook formula does not apply).
 * All sizes are in bytes (doubles; very large values are approximate, which is fine for display).
 */

export interface PageSizeInput {
  vaBits: number;
  paBits: number;
  /** log2 of the page size. */
  pageShift: number;
  pteBytes: number;
  /** Process size in KiB. */
  procKiB: number;
}

export interface PageSizeResult {
  /** Page shift actually used: the input clamped so that page number and frame number stay ≥ 0. */
  shift: number;
  clamped: boolean;
  pageBytes: number;
  offsetBits: number;
  pageNumberBits: number;
  frameNumberBits: number;
  pages: number;
  frames: number;
  flatTableBytes: number;
  /** Pages needed just to store the flat table (the motivation for hierarchical tables). */
  flatTablePages: number;
  /** Bits left in an entry after the frame number (for valid, R/W/X, dirty… bits). May be negative. */
  spareEntryBits: number;
  procBytes: number;
  /** The process size was capped at the size of the virtual address space. */
  procClamped: boolean;
  procPages: number;
  /** The page is larger than the whole process (P > s), so the s ≫ P model does not apply. */
  pageExceedsProc: boolean;
  /** Unused bytes in the process's last page. */
  lastPageWaste: number;
  /** Expected overhead s·e/P + P/2 and its share of the process size. */
  expectedOverhead: number;
  overheadShare: number;
  optimalBytes: number;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

/**
 * The page is larger than the process: the overhead is exact (one entry, P − s wasted). At s = P the
 * textbook average still applies: its P/2 is an expectation over process sizes, and an exact 0 B
 * there would put a misleading dip into the overhead curve.
 */
export const singlePage = (s: number, page: number) => s < page;

/** Table and waste bytes for a process of s bytes: textbook average when s ≥ P, else one page. */
export function overheadAt(s: number, e: number, page: number) {
  const one = singlePage(s, page);
  const table = one ? e : (s * e) / page;
  const waste = one ? page - s : page / 2;
  return { table, waste, total: table + waste };
}

export function compute(input: PageSizeInput): PageSizeResult {
  const vaBits = clampInt(input.vaBits, 8, 64);
  const paBits = clampInt(input.paBits, 8, 64);
  const wanted = clampInt(input.pageShift, 0, 62);
  const shift = Math.min(wanted, vaBits, paBits);
  const pteBytes = clampInt(input.pteBytes, 1, 1024);
  const pageBytes = 2 ** shift;
  const pages = 2 ** (vaBits - shift);
  const wantedProc = Math.max(1, Number.isFinite(input.procKiB) ? input.procKiB : 1) * 1024;
  const procBytes = Math.min(wantedProc, 2 ** vaBits);
  const procPages = Math.ceil(procBytes / pageBytes);
  const flatTableBytes = pages * pteBytes;
  const expectedOverhead = overheadAt(procBytes, pteBytes, pageBytes).total;
  const optimalBytes = Math.sqrt(2 * procBytes * pteBytes);
  return {
    shift,
    clamped: shift !== wanted,
    pageBytes,
    offsetBits: shift,
    pageNumberBits: vaBits - shift,
    frameNumberBits: paBits - shift,
    pages,
    frames: 2 ** (paBits - shift),
    flatTableBytes,
    flatTablePages: Math.ceil(flatTableBytes / pageBytes),
    spareEntryBits: pteBytes * 8 - (paBits - shift),
    procBytes,
    procClamped: procBytes !== wantedProc,
    procPages,
    pageExceedsProc: singlePage(procBytes, pageBytes),
    lastPageWaste: procPages * pageBytes - procBytes,
    expectedOverhead,
    overheadShare: expectedOverhead / procBytes,
    optimalBytes,
  };
}

/** Overhead curve over page shifts lo..hi: [pageBytes, table, waste, total]. */
export function overheadCurve(
  procBytes: number,
  pteBytes: number,
  lo = 9,
  hi = 30,
): { page: number; table: number; waste: number; total: number }[] {
  const out = [];
  for (let k = lo; k <= hi; k++) {
    const page = 2 ** k;
    out.push({ page, ...overheadAt(procBytes, pteBytes, page) });
  }
  return out;
}

const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB'] as const;

/** Binary units (1 KB = 1024 B, as in the textbooks): 4096 → { value: 4, unit: 'KB' }. */
export function splitBytes(bytes: number): { value: number; unit: (typeof UNITS)[number] } {
  let v = Math.max(0, bytes);
  let i = 0;
  while (v >= 1024 && i < UNITS.length - 1) {
    v /= 1024;
    i++;
  }
  return { value: v, unit: UNITS[i]! };
}
