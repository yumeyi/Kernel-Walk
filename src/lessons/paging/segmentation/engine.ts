import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Segmentation with two processes (A and B). A logical address is a pair (segment, offset). Each
 * process has a segment table of `length` entries (the segment-table length register, STLR is the
 * number of entries); an entry holds the physical base and the limit (size) of the segment.
 * Physical memory is a fixed 8 KiB so that the memory map stays readable.
 */

export const MEMORY = 8192;

export const LIMITS = {
  maxSegments: 8,
  maxOffset: 65535,
  maxAccesses: 12,
} as const;

export type Pid = 'A' | 'B';

export interface Segment {
  base: number;
  limit: number;
}

export interface SegAccess {
  pid: Pid;
  seg: number;
  offset: number;
}

export interface SegInput {
  /** The segment table is the array itself: its length is the STLR. */
  A: Segment[];
  B: Segment[];
  accesses: SegAccess[];
}

export type Stage = 'idle' | 'select' | 'range' | 'compare' | 'limit' | 'translated';
export type Outcome = 'ok' | 'range' | 'limit';

export interface SegState {
  index: number;
  stage: Stage;
  access: SegAccess | null;
  physical: number | null;
  results: { access: SegAccess; physical: number | null; outcome: Outcome }[];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

const normTable = (t: Segment[] | undefined): Segment[] =>
  (t ?? []).slice(0, LIMITS.maxSegments).map((s) => {
    const base = clampInt(s?.base, 0, MEMORY - 1);
    // A segment must lie inside physical memory; the hardware does not check this, the OS does.
    return { base, limit: clampInt(s?.limit, 1, MEMORY - base) };
  });

export function normalize(input: SegInput): SegInput {
  return {
    A: normTable(input?.A),
    B: normTable(input?.B),
    accesses: (input?.accesses ?? []).slice(0, LIMITS.maxAccesses).map((a) => ({
      pid: a?.pid === 'B' ? 'B' : 'A',
      seg: clampInt(a?.seg, 0, 99),
      offset: clampInt(a?.offset, 0, LIMITS.maxOffset),
    })),
  };
}

/** Parses "A:2:53, B 0 0x10" (process, segment, offset); unparsable groups are skipped. */
export function parseAccesses(text: string): SegAccess[] {
  const out: SegAccess[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const m = /^\s*([ab])\s*[: ]\s*(\d+)\s*[: ]\s*(0x[0-9a-f]+|\d+)\s*$/i.exec(g);
    if (m)
      out.push({
        pid: m[1]!.toUpperCase() as Pid,
        seg: Number(m[2]),
        offset: Number(m[3]),
      });
  }
  return out;
}

export const formatAccesses = (list: SegAccess[]) =>
  // i18n-ok: written back into the input box, which parses commas
  list.map((a) => `${a.pid}:${a.seg}:${a.offset}`).join(', ');

export function simulate(raw: SegInput): Trace<SegState, StringKey> {
  const input = normalize(raw);
  const base: SegState = {
    index: -1,
    stage: 'idle',
    access: null,
    physical: null,
    results: [],
  };
  const steps: Step<SegState, StringKey>[] = [
    {
      state: base,
      narration: {
        key: input.accesses.length === 0 ? 'step.empty' : 'step.start',
        params: { n: input.accesses.length },
      },
      marks: [],
    },
  ];
  let results = base.results;
  input.accesses.forEach((access, index) => {
    const table = input[access.pid];
    const common = { index, access, results };
    const { pid, seg, offset } = access;
    steps.push({
      state: { ...base, ...common, stage: 'select' },
      narration: { key: 'step.select', params: { pid, s: seg, d: offset, len: table.length } },
      marks: ['stlr-check'],
    });
    const entry = table[seg];
    if (!entry) {
      results = [...results, { access, physical: null, outcome: 'range' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'range', results },
        narration: { key: 'step.range', params: { pid, s: seg, len: table.length } },
        marks: ['stlr-trap'],
      });
      return;
    }
    if (offset >= entry.limit) {
      results = [...results, { access, physical: null, outcome: 'limit' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'limit', results },
        narration: {
          key: 'step.limit',
          params: { s: seg, d: offset, base: entry.base, limit: entry.limit },
        },
        marks: ['limit-check', 'limit-trap'],
      });
      return;
    }
    steps.push({
      state: { ...base, ...common, stage: 'compare' },
      narration: {
        key: 'step.compare',
        params: { s: seg, d: offset, base: entry.base, limit: entry.limit },
      },
      marks: ['limit-check'],
    });
    const physical = entry.base + offset;
    results = [...results, { access, physical, outcome: 'ok' as const }];
    steps.push({
      state: { ...base, ...common, stage: 'translated', physical, results },
      narration: {
        key: 'step.physical',
        params: { base: entry.base, d: offset, pa: physical },
      },
      marks: ['add'],
    });
  });
  return steps;
}
