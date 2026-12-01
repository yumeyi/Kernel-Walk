import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Walking a rows×cols array stored in row-major order through `frames` page frames with LRU
 * replacement. The array starts at the beginning of a page. Consecutive accesses that stay in the
 * same page are collapsed into one step (the second access of a run cannot fault), so the trace
 * shows page changes only; the totals count every access. Elements: 4 bytes.
 */

export const ELEM_BYTES = 4;
export const LIMITS = {
  rows: [1, 64],
  cols: [1, 64],
  frames: [1, 16],
} as const;
export const PAGE_SIZES = [64, 128, 256, 512, 1024, 4096] as const;
export const MAX_STEPS = 400;

export type Order = 'row' | 'col';
export interface ArrayInput {
  rows: number;
  cols: number;
  pageBytes: number;
  frames: number;
  order: Order;
}

export type ArrayStage = 'start' | 'hit' | 'fault' | 'evict' | 'truncated' | 'done';

export interface ArrayState {
  index: number;
  stage: ArrayStage;
  /** Element being accessed (row, column), or null before/after the walk. */
  at: { i: number; j: number } | null;
  page: number | null;
  /** Resident pages, least recently used first. */
  resident: number[];
  victim: number | null;
  /** Counts so far (steps) – exact totals live in `totals`. */
  faults: number;
  accesses: number;
  totalPages: number;
  totals: { faults: number; accesses: number };
  truncated: boolean;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

/** Same digit grouping as the comparison box below the stage (1,024). */
const num = (n: number) => n.toLocaleString('en-US');

export function normalizeArray(input: ArrayInput): ArrayInput {
  const nearest = PAGE_SIZES.reduce((a, b) =>
    Math.abs(b - input.pageBytes) < Math.abs(a - input.pageBytes) ? b : a,
  );
  return {
    rows: clampInt(input.rows, ...LIMITS.rows),
    cols: clampInt(input.cols, ...LIMITS.cols),
    frames: clampInt(input.frames, ...LIMITS.frames),
    pageBytes: Number.isFinite(input.pageBytes) ? nearest : PAGE_SIZES[0],
    order: input.order === 'col' ? 'col' : 'row',
  };
}

const pageOf = (inp: ArrayInput, i: number, j: number) =>
  Math.floor(((i * inp.cols + j) * ELEM_BYTES) / inp.pageBytes);

/** Exact fault count without building a trace (used for the comparison and the totals). */
export function countFaults(raw: ArrayInput): { faults: number; accesses: number; pages: number } {
  const inp = normalizeArray(raw);
  const resident: number[] = [];
  let faults = 0;
  let last = -1;
  for (let a = 0; a < inp.rows * inp.cols; a++) {
    const [i, j] =
      inp.order === 'row'
        ? [Math.floor(a / inp.cols), a % inp.cols]
        : [a % inp.rows, Math.floor(a / inp.rows)];
    const p = pageOf(inp, i, j);
    if (p === last) continue;
    last = p;
    const k = resident.indexOf(p);
    if (k >= 0) resident.splice(k, 1);
    else {
      faults++;
      if (resident.length >= inp.frames) resident.shift();
    }
    resident.push(p);
  }
  return {
    faults,
    accesses: inp.rows * inp.cols,
    pages: Math.ceil((inp.rows * inp.cols * ELEM_BYTES) / inp.pageBytes),
  };
}

export function simulateArray(raw: ArrayInput): Trace<ArrayState, StringKey> {
  const inp = normalizeArray(raw);
  const total = countFaults(inp);
  const steps: Step<ArrayState, StringKey>[] = [];
  const base: ArrayState = {
    index: -1,
    stage: 'start',
    at: null,
    page: null,
    resident: [],
    victim: null,
    faults: 0,
    accesses: 0,
    totalPages: total.pages,
    totals: { faults: total.faults, accesses: total.accesses },
    truncated: false,
  };
  let s = base;
  const push = (
    patch: Partial<ArrayState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    Object.freeze(s.resident);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  push(
    {},
    inp.order === 'row' ? 'arr.startRow' : 'arr.startCol',
    {
      rows: inp.rows,
      cols: inp.cols,
      pages: total.pages,
      size: inp.pageBytes,
      per: inp.pageBytes / ELEM_BYTES,
      frames: inp.frames,
    },
    [],
  );

  let resident: number[] = [];
  let last = -1;
  let faults = 0;
  let emitted = 0;
  let truncated = false;
  let accesses = 0;
  const loopMark = inp.order === 'row' ? 'row-loop' : 'col-loop';
  for (let a = 0; a < inp.rows * inp.cols; a++) {
    const [i, j] =
      inp.order === 'row'
        ? [Math.floor(a / inp.cols), a % inp.cols]
        : [a % inp.rows, Math.floor(a / inp.rows)];
    accesses++;
    const p = pageOf(inp, i, j);
    if (p === last) continue;
    last = p;
    const k = resident.indexOf(p);
    if (emitted >= MAX_STEPS) {
      truncated = true;
      // keep the model running silently so the final counts stay exact
      if (k >= 0) resident = [...resident.slice(0, k), ...resident.slice(k + 1), p];
      else {
        faults++;
        resident = [...(resident.length >= inp.frames ? resident.slice(1) : resident), p];
      }
      continue;
    }
    emitted++;
    if (k >= 0) {
      resident = [...resident.slice(0, k), ...resident.slice(k + 1), p];
      push(
        { stage: 'hit', at: { i, j }, page: p, resident, victim: null, accesses },
        'arr.hit',
        { i, j, p },
        [loopMark],
      );
    } else {
      faults++;
      let victim: number | null = null;
      if (resident.length >= inp.frames) {
        victim = resident[0]!;
        resident = resident.slice(1);
      }
      resident = [...resident, p];
      push(
        {
          stage: victim === null ? 'fault' : 'evict',
          at: { i, j },
          page: p,
          resident,
          victim,
          faults,
          accesses,
        },
        victim === null ? 'arr.fault' : 'arr.evict',
        { i, j, p, v: victim ?? 0 },
        [loopMark],
      );
    }
  }
  if (truncated)
    push(
      {
        stage: 'truncated',
        resident,
        at: null,
        page: null,
        victim: null,
        truncated: true,
        faults: total.faults,
        accesses: total.accesses,
      },
      'arr.truncated',
      { max: MAX_STEPS, faults: num(total.faults) },
      [],
    );
  push(
    {
      stage: 'done',
      resident,
      at: null,
      page: null,
      victim: null,
      faults: total.faults,
      accesses: total.accesses,
    },
    'arr.done',
    { faults: num(total.faults), accesses: num(total.accesses), pages: num(total.pages) },
    [],
  );
  return steps;
}
