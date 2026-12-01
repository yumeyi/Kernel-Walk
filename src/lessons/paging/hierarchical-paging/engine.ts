import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Multi-level page-table walk. Every scenario translates one fixed virtual address through a
 * synthetic but deterministic set of tables (frame numbers are derived from the level and the
 * indexes used so far), so tests and the lesson text can quote exact numbers.
 *
 * Simplifications (stated in the lesson): only the present and page-size bits of an entry are
 * modeled; permission bits, accessed/dirty bits and the TLB are left out.
 */

export const SCENARIOS = ['two-level', 'four-level', 'five-level', 'huge', 'fault'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'split' | 'walk' | 'combine' | 'access' | 'fault';
export const PHASES: Phase[] = ['split', 'walk', 'combine', 'access', 'fault'];

export interface LevelDef {
  name: string;
  bits: number;
}

export interface Config {
  vaBits: number;
  offsetBits: number;
  pteBytes: number;
  /** Top level first. */
  levels: LevelDef[];
  va: bigint;
  /** The last level is a leaf with the page-size bit set (a huge page). */
  huge: boolean;
  /** 0-based level whose entry is not present. */
  faultAt: number | null;
}

const LOW48 = 0x00007f3a5c218b40n;

export const CONFIGS: Record<ScenarioId, Config> = {
  'two-level': {
    vaBits: 32,
    offsetBits: 12,
    pteBytes: 4,
    levels: [
      { name: 'PD', bits: 10 },
      { name: 'PT', bits: 10 },
    ],
    va: 0x08049f2cn,
    huge: false,
    faultAt: null,
  },
  'four-level': {
    vaBits: 48,
    offsetBits: 12,
    pteBytes: 8,
    levels: [
      { name: 'PML4', bits: 9 },
      { name: 'PDPT', bits: 9 },
      { name: 'PD', bits: 9 },
      { name: 'PT', bits: 9 },
    ],
    va: LOW48,
    huge: false,
    faultAt: null,
  },
  'five-level': {
    vaBits: 57,
    offsetBits: 12,
    pteBytes: 8,
    levels: [
      { name: 'PML5', bits: 9 },
      { name: 'PML4', bits: 9 },
      { name: 'PDPT', bits: 9 },
      { name: 'PD', bits: 9 },
      { name: 'PT', bits: 9 },
    ],
    va: (3n << 48n) | LOW48,
    huge: false,
    faultAt: null,
  },
  huge: {
    vaBits: 48,
    offsetBits: 21,
    pteBytes: 8,
    levels: [
      { name: 'PML4', bits: 9 },
      { name: 'PDPT', bits: 9 },
      { name: 'PD', bits: 9 },
    ],
    va: LOW48,
    huge: true,
    faultAt: null,
  },
  fault: {
    vaBits: 48,
    offsetBits: 12,
    pteBytes: 8,
    levels: [
      { name: 'PML4', bits: 9 },
      { name: 'PDPT', bits: 9 },
      { name: 'PD', bits: 9 },
      { name: 'PT', bits: 9 },
    ],
    va: LOW48,
    huge: false,
    faultAt: 2,
  },
};

export interface Field {
  label: string;
  bits: number;
  /** Index into that level's table (or the byte offset for the last field). */
  value: number;
}

export interface Row {
  name: string;
  index: number;
  /** Physical address of the table that this row indexes. */
  table: string;
  /** Physical address of the selected entry. */
  entryAddr: string;
  /** Frame number held by the entry once it has been read; null while still unread. */
  frame: string | null;
  kind: 'read' | 'pointer' | 'leaf' | 'absent';
}

export interface WalkState {
  phase: Phase;
  va: string;
  fields: Field[];
  rows: Row[];
  /** Number of physical-memory accesses made so far. */
  accesses: number;
  pa: string | null;
}

export const hex = (n: bigint | number, width = 0) =>
  '0x' + n.toString(16).toUpperCase().padStart(width, '0');

/** The CPU's root-table register (CR3-like): frame 0x100. */
export const ROOT_FRAME = 0x100n;

/** Indexes of the walk, top level first, plus the byte offset. */
export function splitAddress(cfg: Config): { indexes: number[]; offset: number } {
  const total = BigInt(cfg.levels.reduce((n, l) => n + l.bits, 0) + cfg.offsetBits);
  let shift = total;
  const indexes = cfg.levels.map((l) => {
    shift -= BigInt(l.bits);
    return Number((cfg.va >> shift) & ((1n << BigInt(l.bits)) - 1n));
  });
  return { indexes, offset: Number(cfg.va & ((1n << BigInt(cfg.offsetBits)) - 1n)) };
}

/** Frame of the table reached after following `indexes` (deterministic, collision-free enough for display). */
export function tableFrame(depth: number, indexes: number[]): bigint {
  let h = BigInt(depth + 1) * 0x111n;
  for (const i of indexes) h = (h * 31n + BigInt(i) + 7n) % 0x7ffffn;
  return 0x200n + h;
}

/** Base physical address of the data page (huge pages are 2 MB aligned). */
export function dataBase(cfg: Config): bigint {
  return cfg.huge ? 0x12400000n : 0x5a3c0000n;
}

export function simulate(scenario: ScenarioId): Trace<WalkState, StringKey> {
  const cfg = CONFIGS[scenario];
  const { indexes, offset } = splitAddress(cfg);
  const n = cfg.levels.length;
  const finalFields: Field[] = [
    ...cfg.levels.map((l, i) => ({ label: l.name, bits: l.bits, value: indexes[i]! })),
    { label: 'offset', bits: cfg.offsetBits, value: offset },
  ];
  // The MMU cannot know a page is huge before it reads the PD entry, so the address is first cut
  // as for a normal 4 KB page; the last index merges into the offset only when PS=1 is seen.
  let fields: Field[] = finalFields;
  if (cfg.huge) {
    const normal = splitAddress({
      ...cfg,
      offsetBits: 12,
      levels: [...cfg.levels, { name: 'PT', bits: 9 }],
    });
    fields = [
      ...normal.indexes.map((v, i) => ({
        label: i < n ? cfg.levels[i]!.name : 'PT',
        bits: 9,
        value: v,
      })),
      { label: 'offset', bits: 12, value: normal.offset },
    ];
  }
  const steps: Step<WalkState, StringKey>[] = [];
  let rows: Row[] = [];
  let accesses = 0;
  let pa: string | null = null;

  const push = (
    phase: Phase,
    key: StringKey,
    marks: string[],
    params: Record<string, string | number> = {},
  ) =>
    steps.push({
      state: { phase, va: hex(cfg.va), fields, rows, accesses, pa },
      narration: { key, params },
      marks,
    });

  // cutting the address into indexes is what the index line does; the walk starts from CR3
  push('split', cfg.huge ? 'split.huge' : 'split', ['start', 'index'], {
    va: hex(cfg.va),
    vaBits: cfg.vaBits,
    n: cfg.huge ? n + 1 : n,
    offsetBits: cfg.huge ? 12 : cfg.offsetBits,
    pageSize: '4 KB',
  });

  let table = ROOT_FRAME;
  for (let k = 0; k < n; k++) {
    const level = cfg.levels[k]!;
    const idx = indexes[k]!;
    const entryAddr = (table << 12n) + BigInt(idx * cfg.pteBytes);
    accesses++;
    const row: Row = {
      name: level.name,
      index: idx,
      table: hex(table << 12n),
      entryAddr: hex(entryAddr),
      frame: null,
      kind: 'read',
    };
    rows = [...rows, row];
    push('walk', 'walk.index', ['index', 'read'], {
      step: k + 1,
      // until the PD entry's PS bit is read, a huge-page walk looks like a 4-level one
      levels: cfg.huge ? n + 1 : n,
      name: level.name,
      index: idx,
      table: row.table,
      entryAddr: row.entryAddr,
      n: accesses,
    });

    const last = k === n - 1;
    if (cfg.faultAt === k) {
      rows = [...rows.slice(0, -1), { ...row, kind: 'absent' }];
      push('fault', 'fault', ['fault'], { name: level.name, n: accesses });
      return steps;
    }
    if (last) {
      const frame = dataBase(cfg) >> 12n;
      rows = [...rows.slice(0, -1), { ...row, frame: hex(frame), kind: 'leaf' }];
      if (cfg.huge) fields = finalFields;
      push('walk', cfg.huge ? 'walk.huge' : 'walk.frame', [cfg.huge ? 'huge' : 'next'], {
        name: level.name,
        frame: hex(frame),
      });
    } else {
      table = tableFrame(k, indexes.slice(0, k + 1));
      rows = [...rows.slice(0, -1), { ...row, frame: hex(table), kind: 'pointer' }];
      push('walk', 'walk.next', ['next'], {
        name: level.name,
        next: cfg.levels[k + 1]!.name,
        frame: hex(table),
      });
    }
  }

  const base = dataBase(cfg);
  const physical = base + BigInt(offset);
  pa = hex(physical);
  push('combine', 'combine', [cfg.huge ? 'huge' : 'combine'], {
    base: hex(base),
    offset: hex(offset),
    pa,
  });
  accesses++;
  push('access', 'access', ['access'], { n: accesses, walks: n });
  return steps;
}

/**
 * The table columns the walk diagram shows. A huge-page walk is drawn with the PT level a 4 KB walk
 * would use, because the MMU only learns at the PD entry that it is not needed (it is then skipped).
 */
export function diagramLevels(cfg: Config): LevelDef[] {
  return cfg.huge ? [...cfg.levels, { name: 'PT', bits: 9 }] : cfg.levels;
}

/** Size in bytes of one table, and how many entries it holds. */
export function tableSize(cfg: Config, level: number) {
  const entries = 2 ** cfg.levels[level]!.bits;
  return { entries, bytes: entries * cfg.pteBytes };
}
