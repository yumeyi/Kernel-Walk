/*
 * Frame allocation: split `frames` physical frames among n processes.
 *  - equal:        every process gets the same share
 *  - proportional: share ∝ process size (pages)
 *  - priority:     share ∝ priority (larger number = more important)
 * Then two corrections that real allocators need, in this order:
 *  1. no process gets more frames than it has pages (extra frames could never be used);
 *  2. every process gets at least `minFrames` (the architectural minimum), from the free pool first,
 *     then from the process with the most spare frames.
 * Frames that remain after capping and flooring stay in a free pool.
 * Pure and total: never throws, never returns negative counts.
 */

export type Method = 'equal' | 'proportional' | 'priority';
export const METHODS: Method[] = ['equal', 'proportional', 'priority'];

export const LIMITS = {
  frames: [1, 10_000],
  procs: [1, 8],
  pages: [1, 10_000],
  priority: [1, 10],
  minFrames: [1, 40],
} as const;

export interface ProcSpec {
  pages: number;
  priority: number;
}

export interface AllocInput {
  frames: number;
  procs: ProcSpec[];
  method: Method;
  minFrames: number;
}

export interface AllocRow {
  /** Share before corrections (floored). */
  raw: number;
  /** Final number of frames. */
  frames: number;
  /** Required minimum for this process, min(minFrames, pages). */
  need: number;
  /** Frames dropped because the process has fewer pages than its share. */
  capped: number;
  /** Frames of its (capped) share handed to processes below their minimum. */
  donated: number;
  /** frames / pages, i.e. how much of the address space can be resident. */
  residentRatio: number;
}

export interface AllocResult {
  rows: AllocRow[];
  /** Frames left unassigned (flooring remainder + frames freed by the page-count cap). */
  pool: number;
  /** Σ need > frames: not every process can reach its minimum, so something must be swapped out. */
  infeasible: boolean;
  /** Processes that received fewer than `need` frames (only when infeasible). */
  starved: number;
}

const clampInt = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(input: AllocInput): AllocInput {
  return {
    frames: clampInt(input.frames, LIMITS.frames),
    method: METHODS.includes(input.method) ? input.method : 'equal',
    minFrames: clampInt(input.minFrames, LIMITS.minFrames),
    procs: input.procs.slice(0, LIMITS.procs[1]).map((p) => ({
      pages: clampInt(p.pages, LIMITS.pages),
      priority: clampInt(p.priority, LIMITS.priority),
    })),
  };
}

function weight(p: ProcSpec, method: Method): number {
  return method === 'proportional' ? p.pages : method === 'priority' ? p.priority : 1;
}

/**
 * The table's note for one row, as a string key and its parameters (one copy of the rule). A
 * process with fewer pages than the minimum is raised to all of its pages, not to the minimum
 * (Fix16 L-U15-03).
 */
export function rowNote(
  r: AllocResult,
  i: number,
  minFrames: number,
):
  | { key: 'note.starved' | 'note.raised'; params?: undefined }
  | { key: 'note.capped' | 'note.donated'; params: { n: number } }
  | { key: 'note.raisedPages'; params: { n: number; min: number } }
  | null {
  const row = r.rows[i]!;
  if (r.infeasible && row.frames < row.need) return { key: 'note.starved' };
  if (row.capped > 0) return { key: 'note.capped', params: { n: row.capped } };
  if (row.frames > row.raw && row.frames <= row.need)
    return row.need < minFrames
      ? { key: 'note.raisedPages', params: { n: row.need, min: minFrames } }
      : { key: 'note.raised' };
  if (row.donated > 0) return { key: 'note.donated', params: { n: row.donated } };
  return null;
}

export function allocate(rawInput: AllocInput): AllocResult {
  const { frames, procs, method, minFrames } = normalize(rawInput);
  const n = procs.length;
  if (n === 0) return { rows: [], pool: frames, infeasible: false, starved: 0 };

  const need = procs.map((p) => Math.min(minFrames, p.pages));
  const total = procs.reduce((s, p) => s + weight(p, method), 0);
  // Integer arithmetic first, then floor: (w / total) * frames can land just below an integer.
  const raw = procs.map((p) => Math.floor((weight(p, method) * frames) / total));

  const needSum = need.reduce((s, v) => s + v, 0);
  const infeasible = needSum > frames;
  let final: number[];

  if (infeasible) {
    // Convention: when even the minima do not fit, frames go to P1, P2, ... in order (up to each
    // minimum) whatever the method; the rest must be swapped out.
    let left = frames;
    final = need.map((nd) => {
      const a = Math.min(nd, left);
      left -= a;
      return a;
    });
  } else {
    // 1. a process never holds more frames than it has pages; the excess returns to the pool.
    final = raw.map((a, i) => Math.min(a, procs[i]!.pages));
    // 2. lift anyone below the minimum: free pool first, then the process with most spare frames
    //    (lowest index on ties). Σ need ≤ frames guarantees this always succeeds.
    let pool = frames - final.reduce((s, v) => s + v, 0);
    for (let i = 0; i < n; i++) {
      while (final[i]! < need[i]!) {
        if (pool > 0) {
          pool--;
          final[i]!++;
          continue;
        }
        let donor = -1;
        for (let j = 0; j < n; j++) {
          const spare = final[j]! - need[j]!;
          if (j !== i && spare > 0 && (donor < 0 || spare > final[donor]! - need[donor]!))
            donor = j;
        }
        if (donor < 0) break;
        final[donor]!--;
        final[i]!++;
      }
    }
  }

  const capped = raw.map((a, i) => Math.max(0, a - procs[i]!.pages));
  const used = final.reduce((s, v) => s + v, 0);
  const starved = final.filter((a, i) => a < need[i]!).length;

  return {
    rows: procs.map((p, i) => ({
      raw: raw[i]!,
      frames: final[i]!,
      need: need[i]!,
      capped: capped[i]!,
      donated: infeasible ? 0 : Math.max(0, Math.min(raw[i]!, p.pages) - final[i]!),
      residentRatio: final[i]! / p.pages,
    })),
    pool: frames - used,
    infeasible,
    starved,
  };
}

/*
 * Minimum frames per process: all pages one instruction can touch must be resident at once,
 * otherwise it faults forever (restarting after each fault).
 *   min = instrPages + operands · (1 + indirectLevels) · operandPages
 * with instrPages = 2 when the instruction straddles a page boundary, and each operand
 * possibly straddling too (operandPages = 2).
 */
export interface MinFramesInput {
  instrStraddles: boolean;
  operands: number;
  indirectLevels: number;
  operandStraddles: boolean;
}

export const MIN_LIMITS = { operands: [0, 4], indirect: [0, 3] } as const;

export function minFramesFor(input: MinFramesInput): number {
  const operands = clampInt(input.operands, MIN_LIMITS.operands);
  const indirect = clampInt(input.indirectLevels, MIN_LIMITS.indirect);
  const instr = input.instrStraddles ? 2 : 1;
  const per = input.operandStraddles ? 2 : 1;
  return instr + operands * (1 + indirect) * per;
}
