import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Single-level paging address translation. A logical address of `logicalBits` bits splits into a
 * page number (high bits) and an offset (low `offsetBits` bits). The page table maps a page number
 * to a frame; the physical address is frame × pageSize + offset.
 *
 * Limits keep the page table editable on a phone: at most 16 pages and 16 frames.
 */

export const LIMITS = {
  minLogicalBits: 4,
  maxLogicalBits: 16,
  maxPages: 16,
  maxFrames: 16,
  maxAddresses: 12,
  maxAddress: 2 ** 20 - 1,
} as const;

export interface PageTableEntry {
  valid: boolean;
  frame: number;
}

export interface PagingInput {
  logicalBits: number;
  /** Low bits of an address: the page size is 2^offsetBits bytes. */
  offsetBits: number;
  frames: number;
  /** One entry per page (2^(logicalBits − offsetBits) entries). */
  table: PageTableEntry[];
  addresses: number[];
}

export type Stage = 'idle' | 'split' | 'lookup' | 'translated' | 'fault' | 'range';

export interface PagingState {
  /** Index of the address being translated, or −1 before the first. */
  index: number;
  stage: Stage;
  address: number | null;
  page: number | null;
  offset: number | null;
  frame: number | null;
  physical: number | null;
  /** Outcomes of the addresses that are already finished. */
  results: { address: number; physical: number | null; outcome: 'ok' | 'fault' | 'range' }[];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function pageCount(input: Pick<PagingInput, 'logicalBits' | 'offsetBits'>): number {
  return 2 ** (input.logicalBits - input.offsetBits);
}

/** Fewest offset bits allowed: more page-number bits would exceed `LIMITS.maxPages`. */
export const minOffsetBits = (logicalBits: number) =>
  Math.max(1, logicalBits - Math.log2(LIMITS.maxPages));

export function normalize(input: PagingInput): PagingInput {
  const logicalBits = clampInt(input.logicalBits, LIMITS.minLogicalBits, LIMITS.maxLogicalBits);
  const offsetBits = clampInt(input.offsetBits, minOffsetBits(logicalBits), logicalBits - 1);
  const frames = clampInt(input.frames, 1, LIMITS.maxFrames);
  const pages = 2 ** (logicalBits - offsetBits);
  const table = Array.from({ length: pages }, (_, i) => {
    const e = input.table[i];
    return { valid: !!e?.valid, frame: clampInt(e?.frame ?? 0, 0, frames - 1) };
  });
  return {
    logicalBits,
    offsetBits,
    frames,
    table,
    addresses: input.addresses
      .slice(0, LIMITS.maxAddresses)
      .map((a) => clampInt(a, 0, LIMITS.maxAddress)),
  };
}

export function frameBits(input: Pick<PagingInput, 'frames'>): number {
  return Math.max(1, Math.ceil(Math.log2(Math.max(2, input.frames))));
}

/** Parses "2348, 0x1A4, 17" into numbers; unparsable tokens are skipped. */
export function parseAddresses(text: string): number[] {
  const out: number[] = [];
  for (const tok of text.split(/[\s,;]+/)) {
    if (/^0x[0-9a-f]+$/i.test(tok)) out.push(parseInt(tok, 16));
    else if (/^\d+$/.test(tok)) out.push(Number(tok));
  }
  return out;
}

export const toBinary = (v: number, bits: number) => v.toString(2).padStart(bits, '0');

export function simulate(raw: PagingInput): Trace<PagingState, StringKey> {
  const input = normalize(raw);
  const { offsetBits, logicalBits, table } = input;
  const pageSize = 2 ** offsetBits;
  const base: PagingState = {
    index: -1,
    stage: 'idle',
    address: null,
    page: null,
    offset: null,
    frame: null,
    physical: null,
    results: [],
  };
  const steps: Step<PagingState, StringKey>[] = [
    {
      state: base,
      narration: {
        key: input.addresses.length === 0 ? 'step.empty' : 'step.start',
        params: { pages: table.length, size: pageSize },
      },
      marks: [],
    },
  ];
  let results = base.results;
  input.addresses.forEach((address, index) => {
    const inRange = address < 2 ** logicalBits;
    const page = address >> offsetBits;
    const offset = address & (pageSize - 1);
    const common = { index, address, page, offset, results };
    if (!inRange) {
      results = [...results, { address, physical: null, outcome: 'range' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'range', results },
        narration: { key: 'step.range', params: { a: address, max: 2 ** logicalBits - 1 } },
        marks: ['limit'],
      });
      return;
    }
    steps.push({
      state: { ...base, ...common, stage: 'split' },
      narration: {
        key: 'step.split',
        params: { a: address, p: page, d: offset, pb: logicalBits - offsetBits, db: offsetBits },
      },
      marks: ['split'],
    });
    const pte = table[page]!;
    if (!pte.valid) {
      results = [...results, { address, physical: null, outcome: 'fault' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'fault', results },
        narration: { key: 'step.fault', params: { p: page } },
        marks: ['valid'],
      });
      return;
    }
    steps.push({
      state: { ...base, ...common, stage: 'lookup', frame: pte.frame },
      narration: { key: 'step.lookup', params: { p: page, f: pte.frame } },
      marks: ['lookup'],
    });
    const physical = pte.frame * pageSize + offset;
    results = [...results, { address, physical, outcome: 'ok' as const }];
    steps.push({
      state: { ...base, ...common, stage: 'translated', frame: pte.frame, physical, results },
      narration: {
        key: 'step.physical',
        params: { f: pte.frame, size: pageSize, d: offset, pa: physical },
      },
      marks: ['physical'],
    });
  });
  return steps;
}
