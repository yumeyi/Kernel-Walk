/*
 * I/O CPU overhead & throughput model (SI decimal rates: 1 MB = 1,000 KB, 1 GB = 1,000 MB):
 *   opsPerSec    = (rateMBs * 1000) / chunkKB
 *   irqRate      = opsPerSec / coalesce
 *   switchCpuPct = opsPerSec * modeSwitches * switchUs * 1e-4
 *   copyCpuPct   = cpuCopies * (rateMBs / (memCopyGBs * 1000)) * 100
 *   irqCpuPct    = irqRate * irqUs * 1e-4
 *   totalCpuPct  = switchCpuPct + copyCpuPct + irqCpuPct
 *   avgWaitUs    = ((coalesce - 1) / (2 * opsPerSec)) * 1e6
 */

export const PATHS = ['read-write', 'mmap-write', 'sendfile', 'sendfile-sg'] as const;
export type IoPath = (typeof PATHS)[number];

export interface PathSpec {
  modeSwitches: number;
  cpuCopies: number;
  dmaCopies: number;
  totalCopies: number;
}

export const PATH_SPEC: Record<IoPath, PathSpec> = {
  'read-write': { modeSwitches: 4, cpuCopies: 2, dmaCopies: 2, totalCopies: 4 },
  'mmap-write': { modeSwitches: 4, cpuCopies: 1, dmaCopies: 2, totalCopies: 3 },
  sendfile: { modeSwitches: 2, cpuCopies: 1, dmaCopies: 2, totalCopies: 3 },
  'sendfile-sg': { modeSwitches: 2, cpuCopies: 0, dmaCopies: 2, totalCopies: 2 },
};

export interface IoPerfInput {
  rateMBs: number;
  chunkKB: number;
  switchUs: number;
  memCopyGBs: number;
  irqUs: number;
  coalesce: number;
}

export const LIMITS = {
  rateMBs: [10, 4000] as const,
  chunkKB: [1, 256] as const,
  switchUs: [0.2, 5] as const,
  memCopyGBs: [2, 40] as const,
  irqUs: [0.5, 10] as const,
  coalesce: [1, 64] as const,
} as const;

export const DEFAULT_INPUT: IoPerfInput = {
  rateMBs: 500,
  chunkKB: 4,
  switchUs: 0.5,
  memCopyGBs: 10,
  irqUs: 2,
  coalesce: 1,
};

function clampVal(v: unknown, [min, max]: readonly [number, number], fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(min, Math.min(max, v));
}

/** The chunk sizes the lesson keeps: 0.1 KB steps below 10 KB, whole KB above (slider, chart). */
export const quantizeChunk = (v: number) => (v < 10 ? Math.round(v * 10) / 10 : Math.round(v));

export function normalize(raw?: Partial<IoPerfInput> | null): IoPerfInput {
  return {
    rateMBs: clampVal(raw?.rateMBs, LIMITS.rateMBs, DEFAULT_INPUT.rateMBs),
    chunkKB: clampVal(raw?.chunkKB, LIMITS.chunkKB, DEFAULT_INPUT.chunkKB),
    switchUs:
      Math.round(clampVal(raw?.switchUs, LIMITS.switchUs, DEFAULT_INPUT.switchUs) * 10) / 10,
    memCopyGBs:
      Math.round(clampVal(raw?.memCopyGBs, LIMITS.memCopyGBs, DEFAULT_INPUT.memCopyGBs) * 10) / 10,
    irqUs: Math.round(clampVal(raw?.irqUs, LIMITS.irqUs, DEFAULT_INPUT.irqUs) * 10) / 10,
    coalesce: Math.round(clampVal(raw?.coalesce, LIMITS.coalesce, DEFAULT_INPUT.coalesce)),
  };
}

export interface IoPerfResult {
  path: IoPath;
  spec: PathSpec;
  opsPerSec: number;
  irqRate: number;
  switchCpuPct: number;
  copyCpuPct: number;
  irqCpuPct: number;
  totalCpuPct: number;
  maxThroughputMBs: number;
  saturated: boolean;
  avgCoalesceWaitUs: number;
  maxCoalesceWaitUs: number;
}

export function compute(raw: IoPerfInput, path: IoPath): IoPerfResult {
  const input = normalize(raw);
  const safePath: IoPath = PATHS.includes(path) ? path : 'read-write';
  const spec = PATH_SPEC[safePath];

  const opsPerSec = (input.rateMBs * 1000) / input.chunkKB;
  const irqRate = opsPerSec / input.coalesce;
  const switchCpuPct = opsPerSec * spec.modeSwitches * input.switchUs * 1e-4;
  const copyCpuPct = spec.cpuCopies * (input.rateMBs / (input.memCopyGBs * 1000)) * 100;
  const irqCpuPct = irqRate * input.irqUs * 1e-4;
  const totalCpuPct = switchCpuPct + copyCpuPct + irqCpuPct;
  const maxThroughputMBs = totalCpuPct > 0 ? (100 / totalCpuPct) * input.rateMBs : Infinity;
  const avgCoalesceWaitUs = ((input.coalesce - 1) / (2 * opsPerSec)) * 1e6;
  const maxCoalesceWaitUs = ((input.coalesce - 1) / opsPerSec) * 1e6;

  return {
    path: safePath,
    spec,
    opsPerSec,
    irqRate,
    switchCpuPct,
    copyCpuPct,
    irqCpuPct,
    totalCpuPct,
    maxThroughputMBs,
    saturated: totalCpuPct > 100,
    avgCoalesceWaitUs,
    maxCoalesceWaitUs,
  };
}

export function compareAllPaths(raw: IoPerfInput): Record<IoPath, IoPerfResult> {
  return {
    'read-write': compute(raw, 'read-write'),
    'mmap-write': compute(raw, 'mmap-write'),
    sendfile: compute(raw, 'sendfile'),
    'sendfile-sg': compute(raw, 'sendfile-sg'),
  };
}

export function chunkCurve(raw: IoPerfInput, path: IoPath, n = 48): [number, number][] {
  const input = normalize(raw);
  const [lo, hi] = LIMITS.chunkKB;
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const chunkKB = lo * Math.pow(hi / lo, i / n);
    pts.push([chunkKB, compute({ ...input, chunkKB }, path).totalCpuPct]);
  }
  return pts;
}

export function coalesceCurve(raw: IoPerfInput, path: IoPath): [number, number][] {
  const input = normalize(raw);
  const pts: [number, number][] = [];
  const ks = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 52, 56, 60, 64];
  for (const coalesce of ks) {
    pts.push([coalesce, compute({ ...input, coalesce }, path).totalCpuPct]);
  }
  return pts;
}
