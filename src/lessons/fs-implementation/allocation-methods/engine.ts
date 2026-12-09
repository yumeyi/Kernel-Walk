import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * File-allocation methods on a small disk of 32 blocks. The same file operations are replayed under
 * each method so layouts and costs can be compared.
 *  - contiguous: one run per file (start, length). Growth in place or by relocation.
 *  - extent:     a few runs per file; falls back to the largest free runs when no single run fits.
 *  - linked:     each block stores the number of the next one; random access follows the chain.
 *  - fat:        like linked, but the pointers live in a table (FAT) held in memory.
 *  - indexed:    one index block lists all data blocks (here at most INDEX_CAPACITY of them).
 * New blocks for linked / fat / indexed are always the lowest-numbered free blocks. The FAT method
 * reserves FAT_BLOCKS blocks at the start of the disk for the table.
 */

export const METHODS = ['contiguous', 'extent', 'linked', 'fat', 'indexed'] as const;
export type Method = (typeof METHODS)[number];

export const DISK = { blocks: 32, columns: 8, fatBlocks: 2, indexCapacity: 10 } as const;
export const LIMITS = { maxActions: 60, maxFileBlocks: 24 } as const;

export type Action =
  | { kind: 'create'; name: string; size: number }
  | { kind: 'delete'; name: string }
  | { kind: 'extend'; name: string; blocks: number }
  | { kind: 'read'; name: string; block: number };

export interface AllocInput {
  method: Method;
  /** Blocks already occupied by other users' files (to start with a fragmented disk). */
  occupied: number[];
  actions: Action[];
}

export type Cell =
  | { kind: 'free' }
  | { kind: 'data'; file: string; logical: number }
  | { kind: 'index'; file: string }
  | { kind: 'fat' }
  | { kind: 'other' };

export interface FileRec {
  name: string;
  /** Data blocks in logical order. */
  blocks: number[];
  indexBlock: number | null;
  /** Number of fragments (maximal runs of consecutive blocks). */
  fragments: number;
}

export interface AllocState {
  method: Method;
  cells: readonly Cell[];
  files: readonly FileRec[];
  /** Disk blocks read by the latest `read`, in order; empty otherwise. */
  path: readonly number[];
  /** Disk accesses of the latest read (0 if the latest action was not a read). */
  accesses: number;
  /** Pointer hops done in memory (FAT). */
  memoryHops: number;
  failed: boolean;
  /** Blocks copied by a relocation on the latest action. */
  copied: number;
}

const free = (c: Cell) => c.kind === 'free';

/** Maximal runs of consecutive block numbers, in the file's logical order: (start, length). */
export function extentsOf(blocks: readonly number[]): { start: number; length: number }[] {
  const out: { start: number; length: number }[] = [];
  for (const b of blocks) {
    const last = out[out.length - 1];
    if (last && b === last.start + last.length) last.length++;
    else out.push({ start: b, length: 1 });
  }
  return out;
}

export function runsOf(blocks: readonly number[]): number {
  return extentsOf(blocks).length;
}

export function freeRuns(cells: readonly Cell[]): { start: number; length: number }[] {
  const out: { start: number; length: number }[] = [];
  let i = 0;
  while (i < cells.length) {
    if (!free(cells[i]!)) {
      i++;
      continue;
    }
    const start = i;
    while (i < cells.length && free(cells[i]!)) i++;
    out.push({ start, length: i - start });
  }
  return out;
}

export function initialState(input: AllocInput): AllocState {
  const cells: Cell[] = Array.from({ length: DISK.blocks }, () => ({ kind: 'free' }) as Cell);
  if (input.method === 'fat') for (let i = 0; i < DISK.fatBlocks; i++) cells[i] = { kind: 'fat' };
  for (const b of input.occupied) {
    if (Number.isInteger(b) && b >= 0 && b < DISK.blocks && cells[b]!.kind === 'free') {
      cells[b] = { kind: 'other' };
    }
  }
  return {
    method: input.method,
    cells,
    files: [],
    path: [],
    accesses: 0,
    memoryHops: 0,
    failed: false,
    copied: 0,
  };
}

export interface Transition {
  state: AllocState;
  narration: { key: StringKey; params?: Record<string, string | number> };
  marks: string[];
}

function withFile(state: AllocState, rec: FileRec): FileRec[] {
  const others = state.files.filter((f) => f.name !== rec.name);
  return [...others, rec].sort((a, b) => a.name.localeCompare(b.name));
}

const mk = (name: string, blocks: number[], indexBlock: number | null): FileRec => ({
  name,
  blocks,
  indexBlock,
  fragments: runsOf(blocks),
});

function writeCells(
  cells: readonly Cell[],
  name: string,
  blocks: number[],
  indexBlock: number | null,
  startLogical = 0,
): Cell[] {
  const out = [...cells];
  blocks.forEach((b, i) => {
    out[b] = { kind: 'data', file: name, logical: startLogical + i };
  });
  if (indexBlock !== null) out[indexBlock] = { kind: 'index', file: name };
  return out;
}

function firstFree(
  cells: readonly Cell[],
  n: number,
  skip: ReadonlySet<number> = new Set(),
): number[] {
  const out: number[] = [];
  for (let i = 0; i < cells.length && out.length < n; i++)
    if (free(cells[i]!) && !skip.has(i)) out.push(i);
  return out;
}

const fail = (
  state: AllocState,
  key: StringKey,
  params: Record<string, string | number>,
  marks: string[],
): Transition => ({
  state: { ...state, path: [], accesses: 0, memoryHops: 0, failed: true, copied: 0 },
  narration: { key, params },
  marks,
});

export function applyAction(state: AllocState, action: Action): Transition {
  const base: AllocState = {
    ...state,
    path: [],
    accesses: 0,
    memoryHops: 0,
    failed: false,
    copied: 0,
  };
  const method = state.method;
  const total = state.cells.filter(free).length;
  const find = (name: string) => state.files.find((f) => f.name === name);

  if (action.kind === 'create') {
    const size = Math.max(1, Math.min(LIMITS.maxFileBlocks, Math.round(action.size) || 1));
    const name = action.name;
    if (find(name)) return fail(state, 'n.exists', { name }, ['exists']);
    switch (method) {
      case 'contiguous': {
        const run = freeRuns(state.cells).find((r) => r.length >= size);
        if (!run) {
          return fail(
            state,
            total >= size ? 'n.failFragmented' : 'n.failFull',
            { name, size, free: total },
            ['fail'],
          );
        }
        const blocks = Array.from({ length: size }, (_, i) => run.start + i);
        return {
          state: {
            ...base,
            cells: writeCells(state.cells, name, blocks, null),
            files: withFile(state, mk(name, blocks, null)),
          },
          narration: { key: 'n.createContiguous', params: { name, size, start: run.start } },
          marks: ['create', 'contiguous'],
        };
      }
      case 'extent': {
        if (total < size) return fail(state, 'n.failFull', { name, size, free: total }, ['fail']);
        const runs = freeRuns(state.cells);
        const whole = runs.find((r) => r.length >= size);
        let blocks: number[] = [];
        if (whole) blocks = Array.from({ length: size }, (_, i) => whole.start + i);
        else {
          let left = size;
          for (const r of [...runs].sort((a, b) => b.length - a.length || a.start - b.start)) {
            const take = Math.min(r.length, left);
            blocks.push(...Array.from({ length: take }, (_, i) => r.start + i));
            left -= take;
            if (left === 0) break;
          }
          blocks.sort((a, b) => a - b);
        }
        const rec = mk(name, blocks, null);
        return {
          state: {
            ...base,
            cells: writeCells(state.cells, name, blocks, null),
            files: withFile(state, rec),
          },
          narration: { key: 'n.createExtent', params: { name, size, n: rec.fragments } },
          marks: ['create', 'extent'],
        };
      }
      case 'indexed': {
        if (size > DISK.indexCapacity) {
          return fail(state, 'n.failIndex', { name, size, cap: DISK.indexCapacity }, ['fail']);
        }
        if (total < size + 1)
          return fail(state, 'n.failFullIndexed', { name, size, total: size + 1, free: total }, [
            'fail',
          ]);
        const got = firstFree(state.cells, size + 1);
        const indexBlock = got[0]!;
        const blocks = got.slice(1);
        return {
          state: {
            ...base,
            cells: writeCells(state.cells, name, blocks, indexBlock),
            files: withFile(state, mk(name, blocks, indexBlock)),
          },
          narration: { key: 'n.createIndexed', params: { name, size, index: indexBlock } },
          marks: ['create', 'indexed'],
        };
      }
      default: {
        if (total < size) return fail(state, 'n.failFull', { name, size, free: total }, ['fail']);
        const blocks = firstFree(state.cells, size);
        const key = method === 'linked' ? 'n.createLinked' : 'n.createFat';
        return {
          state: {
            ...base,
            cells: writeCells(state.cells, name, blocks, null),
            files: withFile(state, mk(name, blocks, null)),
          },
          narration: { key, params: { name, size, fragments: runsOf(blocks) } },
          marks: ['create', method],
        };
      }
    }
  }

  if (action.kind === 'delete') {
    const f = find(action.name);
    // no file of that name: none of the listed functions runs
    if (!f) return fail(state, 'n.noFile', { name: action.name }, []);
    const cells = [...state.cells];
    for (const b of f.blocks) cells[b] = { kind: 'free' };
    if (f.indexBlock !== null) cells[f.indexBlock] = { kind: 'free' };
    return {
      state: { ...base, cells, files: state.files.filter((x) => x.name !== f.name) },
      narration: {
        key: 'n.delete',
        params: { name: f.name, size: f.blocks.length + (f.indexBlock !== null ? 1 : 0) },
      },
      marks: ['delete'],
    };
  }

  if (action.kind === 'extend') {
    const f = find(action.name);
    if (!f) return fail(state, 'n.noFile', { name: action.name }, []);
    const n = Math.max(1, Math.min(LIMITS.maxFileBlocks, Math.round(action.blocks) || 1));
    if (f.blocks.length + n > LIMITS.maxFileBlocks) {
      // the demo's own size cap: no line of the listing
      return fail(state, 'n.failLimit', { name: f.name, max: LIMITS.maxFileBlocks }, []);
    }
    const newSize = f.blocks.length + n;
    if (method === 'contiguous') {
      const last = f.blocks[f.blocks.length - 1]!;
      const room = Array.from({ length: n }, (_, i) => last + 1 + i);
      if (room.every((b) => b < DISK.blocks && free(state.cells[b]!))) {
        return {
          state: {
            ...base,
            cells: writeCells(state.cells, f.name, room, null, f.blocks.length),
            files: withFile(state, mk(f.name, [...f.blocks, ...room], null)),
          },
          narration: { key: 'n.extendInPlace', params: { name: f.name, n } },
          marks: ['extend', 'extend-inplace'],
        };
      }
      // relocate: the file's own blocks count as free while searching
      const cells = state.cells.map((c, i) =>
        f.blocks.includes(i) ? ({ kind: 'free' } as Cell) : c,
      );
      const run = freeRuns(cells).find((r) => r.length >= newSize);
      if (!run) {
        return fail(state, 'n.failGrow', { name: f.name, n, size: newSize }, ['relocate']);
      }
      const blocks = Array.from({ length: newSize }, (_, i) => run.start + i);
      return {
        state: {
          ...base,
          cells: writeCells(cells, f.name, blocks, null),
          files: withFile(state, mk(f.name, blocks, null)),
          copied: f.blocks.length,
        },
        narration: {
          key: 'n.extendMove',
          params: { name: f.name, n, copied: f.blocks.length, start: run.start },
        },
        marks: ['extend', 'relocate'],
      };
    }
    if (method === 'indexed' && newSize > DISK.indexCapacity) {
      return fail(state, 'n.failIndex', { name: f.name, size: newSize, cap: DISK.indexCapacity }, [
        'fail-index',
      ]);
    }
    // the listing's own free-space check in extend() (Fix16 L-U22-02)
    if (total < n)
      return fail(state, 'n.failFull', { name: f.name, size: n, free: total }, ['fail-grow']);
    let blocks: number[];
    const marks = ['extend', method];
    if (method === 'extent') {
      const last = f.blocks[f.blocks.length - 1]!;
      const adjacent: number[] = [];
      for (let b = last + 1; b < DISK.blocks && adjacent.length < n && free(state.cells[b]!); b++)
        adjacent.push(b);
      const inPlace = adjacent.length === n;
      blocks = inPlace ? adjacent : firstFree(state.cells, n);
      // the two branches of extend() light their own line (Fix16 L-U22-03)
      marks.push(inPlace ? 'grow-last' : 'new-extents');
    } else blocks = firstFree(state.cells, n);
    return {
      state: {
        ...base,
        cells: writeCells(state.cells, f.name, blocks, null, f.blocks.length),
        files: withFile(state, mk(f.name, [...f.blocks, ...blocks], f.indexBlock)),
      },
      narration: {
        key: 'n.extend',
        params: { name: f.name, n, fragments: runsOf([...f.blocks, ...blocks]) },
      },
      marks,
    };
  }

  // read
  const f = find(action.name);
  if (!f) return fail(state, 'n.noFile', { name: action.name }, []);
  const k = Math.round(action.block);
  if (!Number.isFinite(k) || k < 0 || k >= f.blocks.length) {
    return fail(
      state,
      'n.badBlock',
      { name: f.name, block: Number.isFinite(k) ? k : 0, n: f.blocks.length },
      ['badblock'],
    );
  }
  let path: number[];
  let memoryHops = 0;
  let key: StringKey;
  switch (method) {
    case 'contiguous':
    case 'extent':
      path = [f.blocks[k]!];
      key = method === 'contiguous' ? 'n.readContiguous' : 'n.readExtent';
      break;
    case 'linked':
      path = f.blocks.slice(0, k + 1);
      key = k === 0 ? 'n.readLinkedFirst' : 'n.readLinked';
      break;
    case 'fat':
      path = [f.blocks[k]!];
      memoryHops = k;
      key = 'n.readFat';
      break;
    case 'indexed':
      path = [f.indexBlock!, f.blocks[k]!];
      key = 'n.readIndexed';
      break;
  }
  return {
    state: { ...base, path, accesses: path.length, memoryHops },
    narration: { key, params: { name: f.name, k, accesses: path.length, block: f.blocks[k]! } },
    marks: ['read', method],
  };
}

export function simulate(input: AllocInput): Trace<AllocState, StringKey> {
  const method = METHODS.includes(input.method) ? input.method : 'contiguous';
  const start = initialState({ ...input, method });
  return buildActionTrace<AllocState, Action, StringKey>(
    { state: start, narration: { key: 'n.init', params: { blocks: DISK.blocks } }, marks: [] },
    input.actions.slice(0, LIMITS.maxActions),
    (state, action) => applyAction(state, action),
  );
}

export interface DiskMetrics {
  free: number;
  largestRun: number;
  metadata: number;
  data: number;
  fragmentedFiles: number;
}

export function metricsOf(state: AllocState): DiskMetrics {
  const runs = freeRuns(state.cells);
  return {
    free: state.cells.filter(free).length,
    largestRun: runs.reduce((a, r) => Math.max(a, r.length), 0),
    metadata: state.cells.filter((c) => c.kind === 'index' || c.kind === 'fat').length,
    data: state.cells.filter((c) => c.kind === 'data').length,
    fragmentedFiles: state.files.filter((f) => f.fragments > 1).length,
  };
}

/** Disk accesses needed to read logical block k of an n-block file under each method. */
export function readCost(method: Method, k: number): number {
  switch (method) {
    case 'linked':
      return k + 1;
    case 'indexed':
      return 2;
    default:
      return 1;
  }
}

export function compareMethods(input: AllocInput) {
  return METHODS.map((method) => {
    const last = simulate({ ...input, method }).at(-1)!.state;
    return { method, state: last, metrics: metricsOf(last) };
  });
}

/** The next free one-letter name, or null when A–Z are all taken. */
export function nextFileName(state: AllocState): string | null {
  const used = new Set(state.files.map((f) => f.name));
  for (let i = 0; i < 26; i++) {
    const n = String.fromCharCode(65 + i);
    if (!used.has(n)) return n;
  }
  return null;
}
