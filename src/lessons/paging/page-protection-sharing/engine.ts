import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Page protection and sharing with two processes (A and B). Each has its own page table with a
 * valid bit, read/write/execute permission bits and a frame number, plus a page-table length
 * register (PTLR) that says how many entries of the table are in use. Page size is fixed at
 * 256 bytes so that the whole machine stays small enough to read at a glance.
 */

export const PAGE_BITS = 8;
export const PAGE_SIZE = 2 ** PAGE_BITS;

export const LIMITS = {
  maxPages: 8,
  frames: 8,
  maxAccesses: 12,
  /** Addresses beyond the largest table (8 pages × 256 B = 2048) are still allowed: they test the PTLR. */
  maxAddress: 4095,
} as const;

export type Pid = 'A' | 'B';
export type Op = 'R' | 'W' | 'X';

export interface PageEntry {
  valid: boolean;
  frame: number;
  r: boolean;
  w: boolean;
  x: boolean;
}

export interface Proc {
  /** Page-table length register: entries 0 … ptlr − 1 exist. */
  ptlr: number;
  /** Always LIMITS.maxPages entries; those at index ≥ ptlr are ignored by the hardware. */
  table: PageEntry[];
}

export interface Access {
  pid: Pid;
  op: Op;
  address: number;
}

export interface ProtectionInput {
  A: Proc;
  B: Proc;
  accesses: Access[];
}

export type Stage = 'idle' | 'split' | 'range' | 'fault' | 'lookup' | 'denied' | 'translated';
export type Outcome = 'ok' | 'range' | 'fault' | 'denied';

export interface ProtectionState {
  index: number;
  stage: Stage;
  access: Access | null;
  page: number | null;
  offset: number | null;
  frame: number | null;
  physical: number | null;
  results: { access: Access; physical: number | null; outcome: Outcome }[];
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

const normProc = (p: Proc | undefined): Proc => ({
  ptlr: clampInt(p?.ptlr ?? 0, 0, LIMITS.maxPages),
  table: Array.from({ length: LIMITS.maxPages }, (_, i) => {
    const e = p?.table?.[i];
    return {
      valid: !!e?.valid,
      frame: clampInt(e?.frame ?? 0, 0, LIMITS.frames - 1),
      r: !!e?.r,
      w: !!e?.w,
      x: !!e?.x,
    };
  }),
});

export function normalize(input: ProtectionInput): ProtectionInput {
  return {
    A: normProc(input.A),
    B: normProc(input.B),
    accesses: (input.accesses ?? []).slice(0, LIMITS.maxAccesses).map((a) => ({
      pid: a.pid === 'B' ? 'B' : 'A',
      op: a.op === 'W' || a.op === 'X' ? a.op : 'R',
      address: clampInt(a.address, 0, LIMITS.maxAddress),
    })),
  };
}

/** Parses "A:R:520, B W 0x2F0" (process, operation, address); unparsable groups are skipped. */
export function parseAccesses(text: string): Access[] {
  const out: Access[] = [];
  for (const group of text.split(/[,;\n]+/)) {
    const m = /^\s*([ab])\s*[: ]\s*([rwx])\s*[: ]\s*(0x[0-9a-f]+|\d+)\s*$/i.exec(group);
    if (!m) continue;
    out.push({
      pid: m[1]!.toUpperCase() as Pid,
      op: m[2]!.toUpperCase() as Op,
      address: Number(m[3]),
    });
  }
  return out;
}

export const formatAccesses = (list: Access[]) =>
  // i18n-ok: written back into the input box, which parses commas
  list.map((a) => `${a.pid}:${a.op}:${a.address}`).join(', ');

export const allows = (e: PageEntry, op: Op) => (op === 'R' ? e.r : op === 'W' ? e.w : e.x);

export const permString = (e: PageEntry) =>
  `${e.r ? 'r' : '-'}${e.w ? 'w' : '-'}${e.x ? 'x' : '-'}`;

/** Frames mapped by more than one (process, page) pair, i.e. shared frames. */
export function frameOwners(input: ProtectionInput): { pid: Pid; page: number }[][] {
  const owners = Array.from({ length: LIMITS.frames }, () => [] as { pid: Pid; page: number }[]);
  for (const pid of ['A', 'B'] as const) {
    const p = input[pid];
    p.table.forEach((e, page) => {
      if (page < p.ptlr && e.valid) owners[e.frame]!.push({ pid, page });
    });
  }
  return owners;
}

export function simulate(raw: ProtectionInput): Trace<ProtectionState, StringKey> {
  const input = normalize(raw);
  const base: ProtectionState = {
    index: -1,
    stage: 'idle',
    access: null,
    page: null,
    offset: null,
    frame: null,
    physical: null,
    results: [],
  };
  const steps: Step<ProtectionState, StringKey>[] = [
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
    const proc = input[access.pid];
    const page = access.address >> PAGE_BITS;
    const offset = access.address & (PAGE_SIZE - 1);
    const common = { index, access, page, offset, results };
    const who = { pid: access.pid, op: access.op, a: access.address };
    steps.push({
      state: { ...base, ...common, stage: 'split' },
      narration: { key: 'step.split', params: { ...who, p: page, d: offset } },
      marks: ['split'],
    });
    if (page >= proc.ptlr) {
      results = [...results, { access, physical: null, outcome: 'range' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'range', results },
        narration: { key: 'step.range', params: { pid: access.pid, p: page, len: proc.ptlr } },
        marks: ['ptlr-check', 'ptlr-trap'],
      });
      return;
    }
    const pte = proc.table[page]!;
    if (!pte.valid) {
      results = [...results, { access, physical: null, outcome: 'fault' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'fault', results },
        narration: { key: 'step.fault', params: { pid: access.pid, p: page } },
        marks: ['ptlr-check', 'valid-check', 'valid-trap'],
      });
      return;
    }
    if (!allows(pte, access.op)) {
      results = [...results, { access, physical: null, outcome: 'denied' as const }];
      steps.push({
        state: { ...base, ...common, stage: 'denied', frame: pte.frame, results },
        narration: {
          key: 'step.denied',
          params: { pid: access.pid, p: page, op: access.op, perm: permString(pte) },
        },
        marks: ['ptlr-check', 'valid-check', 'perm-check', 'perm-trap'],
      });
      return;
    }
    steps.push({
      state: { ...base, ...common, stage: 'lookup', frame: pte.frame },
      narration: {
        key: 'step.lookup',
        params: { pid: access.pid, p: page, perm: permString(pte), op: access.op, f: pte.frame },
      },
      marks: ['ptlr-check', 'valid-check', 'perm-check'],
    });
    const physical = pte.frame * PAGE_SIZE + offset;
    results = [...results, { access, physical, outcome: 'ok' as const }];
    steps.push({
      state: { ...base, ...common, stage: 'translated', frame: pte.frame, physical, results },
      narration: {
        key: 'step.physical',
        params: { f: pte.frame, size: PAGE_SIZE, d: offset, pa: physical },
      },
      marks: ['physical'],
    });
  });
  return steps;
}
