/** Pure maths for a UNIX-style inode: D direct pointers, then single, double and triple indirect. */

export const BLOCK_SIZES = [512, 1024, 2048, 4096, 8192, 16384, 65536] as const;
export const POINTER_SIZES = [2, 4, 8] as const;
export const LIMITS = { maxDirect: 24, maxOffset: 1e15 } as const;

export type Level = 'direct' | 'single' | 'double' | 'triple' | 'beyond';
export const LEVELS: Exclude<Level, 'beyond'>[] = ['direct', 'single', 'double', 'triple'];

export interface Input {
  blockSize: number;
  pointerSize: number;
  direct: number;
  /** Byte offset whose location we want. */
  offset: number;
}

export function normalize(i: Input): Input {
  const c = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.floor(v) : lo));
  return {
    blockSize: BLOCK_SIZES.includes(i.blockSize as never) ? i.blockSize : 4096,
    pointerSize: POINTER_SIZES.includes(i.pointerSize as never) ? i.pointerSize : 4,
    direct: c(i.direct, 0, LIMITS.maxDirect),
    offset: c(i.offset, 0, LIMITS.maxOffset),
  };
}

/** Pointers that fit in one indirect block. */
export const fanout = (i: Input) => BigInt(Math.floor(i.blockSize / i.pointerSize));

/** Number of data blocks reachable through each level (BigInt: triple indirect overflows doubles). */
export function capacity(i: Input): Record<Exclude<Level, 'beyond'>, bigint> {
  const p = fanout(i);
  return { direct: BigInt(i.direct), single: p, double: p * p, triple: p * p * p };
}

/** Data blocks the pointer tree can reach: D + p + p² + p³. */
export function treeBlocks(i: Input): bigint {
  const c = capacity(i);
  return c.direct + c.single + c.double + c.triple;
}
/** A P-byte pointer can name only 2^(8P) different disk blocks. */
export const addressableBlocks = (i: Input): bigint => 1n << BigInt(8 * i.pointerSize);
/** The pointer width, not the tree, sets the limit (e.g. 2-byte pointers, or 4-byte with large blocks). */
export const pointerLimited = (i: Input): boolean => addressableBlocks(i) < treeBlocks(i);

export function maxBlocks(i: Input): bigint {
  const t = treeBlocks(i);
  const a = addressableBlocks(i);
  return t < a ? t : a;
}
export const maxBytes = (i: Input): bigint => maxBlocks(i) * BigInt(i.blockSize);

export interface Location {
  /** Logical block number holding the offset. */
  block: bigint;
  level: Level;
  /** Index inside each indirect block on the way down (empty for direct). */
  path: bigint[];
  /** Disk reads needed to fetch the data block, not counting the inode (already in memory after open). */
  reads: number;
}

export function locate(i: Input): Location {
  const block = BigInt(Math.floor(i.offset / i.blockSize));
  if (block >= addressableBlocks(i)) return { block, level: 'beyond', path: [], reads: 0 };
  const c = capacity(i);
  const p = fanout(i);
  if (block < c.direct) return { block, level: 'direct', path: [], reads: 1 };
  let r = block - c.direct;
  if (r < c.single) return { block, level: 'single', path: [r], reads: 2 };
  r -= c.single;
  if (r < c.double) return { block, level: 'double', path: [r / p, r % p], reads: 3 };
  r -= c.double;
  if (r < c.triple)
    return { block, level: 'triple', path: [r / (p * p), (r / p) % p, r % p], reads: 4 };
  return { block, level: 'beyond', path: [], reads: 0 };
}

const ceilDiv = (a: bigint, b: bigint) => (a + b - 1n) / b;

/**
 * Index (indirect) blocks a file of `n` data blocks needs, filled from block 0 with no holes:
 * the single-indirect block, the double-indirect root plus one second-level block per p data
 * blocks, and likewise for the triple-indirect tree.
 */
export function indexBlocks(i: Input, n: bigint): bigint {
  const p = fanout(i);
  let r = n - BigInt(i.direct);
  let idx = 0n;
  if (r <= 0n) return 0n;
  idx += 1n; // single
  r -= p;
  if (r <= 0n) return idx;
  const d = r < p * p ? r : p * p;
  idx += 1n + ceilDiv(d, p); // double root + its index blocks
  r -= p * p;
  if (r <= 0n) return idx;
  const t = r < p * p * p ? r : p * p * p;
  idx += 1n + ceilDiv(t, p * p) + ceilDiv(t, p); // triple root + two levels below it
  return idx;
}

export interface Overhead {
  /** Index blocks read on the way to the offset's data block (`reads − 1`). */
  onPath: number;
  /** A file that ends at the offset: its data blocks and the index blocks they need. */
  fileBlocks: bigint;
  fileIndex: bigint;
  /** fileIndex as a percentage of fileBlocks. */
  filePct: number;
  /**
   * Whether data plus index blocks fit in the block numbers a pointer can name (Fix16 L-U23-02):
   * with narrow pointers the tree reaches offsets of files that could not exist on the volume.
   */
  fits: boolean;
}

/** Space and read overhead of the index blocks for a file that ends at the chosen offset. */
export function overhead(i: Input): Overhead | null {
  const loc = locate(i);
  if (loc.level === 'beyond') return null;
  const fileBlocks = loc.block + 1n;
  const fileIndex = indexBlocks(i, fileBlocks);
  return {
    onPath: loc.reads - 1,
    fileBlocks,
    fileIndex,
    filePct: (Number(fileIndex) / Number(fileBlocks)) * 100,
    fits: fileBlocks + fileIndex <= addressableBlocks(i),
  };
}

/**
 * With pointer-limited layouts, data and index blocks share the 2^(8P) block numbers: the
 * largest file whose data plus index blocks fit (other metadata still ignored).
 */
export function maxBlocksWithIndex(i: Input): bigint {
  const a = addressableBlocks(i);
  let lo = 0n;
  let hi = maxBlocks(i);
  while (lo < hi) {
    const mid = (lo + hi + 1n) / 2n;
    if (mid + indexBlocks(i, mid) <= a) lo = mid;
    else hi = mid - 1n;
  }
  return lo;
}

/** A percentage with 3 significant digits; tiny non-zero values read "< 0.001%". */
export function pct(v: number): string {
  if (v === 0) return '0%';
  if (v < 0.001) return '< 0.001%';
  return `${Number(v.toPrecision(3))}%`;
}

/** Group digits so huge byte counts stay readable and exact. */
export function group(n: bigint): string {
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

const UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB'];
/** Human-readable size with up to 2 decimals, exact on powers of two. */
export function human(n: bigint): string {
  let u = 0;
  let scaled = n;
  while (scaled >= 1024n * 1024n && u < UNITS.length - 2) {
    scaled /= 1024n;
    u++;
  }
  let v = Number(scaled);
  if (scaled >= 1024n && u < UNITS.length - 1) {
    v /= 1024;
    u++;
  }
  const s = v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  // Trim trailing zeros only after a decimal point: "130" must stay "130".
  return `${s.includes('.') ? s.replace(/\.?0+$/, '') : s} ${UNITS[u]}`;
}
