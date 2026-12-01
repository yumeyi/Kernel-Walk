import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * IA-32 address translation in protected mode: logical address (16-bit selector + 32-bit offset)
 * → segmentation unit (descriptor table, limit check, base) → 32-bit linear address → paging unit
 * (two levels, 10 + 10 + 12 bits, 4 KB pages) → physical address. The tables are synthetic: frame
 * numbers are derived from the indexes so that tests and the lesson text can quote exact values.
 *
 * Simplified: only the fields needed for translation are modeled (base, limit, granularity,
 * present, DPL). Segment type checks, privilege checks, the descriptor cache and the TLB are left
 * out; PAE, PSE and 64-bit mode are not covered.
 */

export const SCENARIOS = ['segmented', 'flat', 'limit-fault', 'page-fault'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'selector' | 'descriptor' | 'linear' | 'paging' | 'fault';
export const PHASES: Phase[] = ['selector', 'descriptor', 'linear', 'paging', 'fault'];

export type Card = 'logical' | 'segment' | 'linear' | 'paging' | 'physical';

export interface Descriptor {
  base: number;
  /** The raw 20-bit limit field. */
  limit: number;
  /** Granularity: limit counts 4 KB units when set, bytes otherwise. */
  g: boolean;
  dpl: number;
  present: boolean;
}

export interface Config {
  selector: number;
  offset: number;
  descriptor: Descriptor;
  /** Where the translation fails (besides a limit violation, decided by the numbers). */
  pteAbsent: boolean;
}

export const GDT_BASE = 0x00090000;
export const CR3 = 0x00100000;

export const CONFIGS: Record<ScenarioId, Config> = {
  segmented: {
    selector: 0x1b, // index 3, GDT, RPL 3
    offset: 0x00123abc,
    descriptor: { base: 0x00400000, limit: 0x003ff, g: true, dpl: 3, present: true },
    pteAbsent: false,
  },
  flat: {
    selector: 0x2b, // index 5, GDT, RPL 3
    offset: 0x08049f2c,
    descriptor: { base: 0, limit: 0xfffff, g: true, dpl: 3, present: true },
    pteAbsent: false,
  },
  'limit-fault': {
    selector: 0x1b,
    offset: 0x00500000,
    descriptor: { base: 0x00400000, limit: 0x003ff, g: true, dpl: 3, present: true },
    pteAbsent: false,
  },
  'page-fault': {
    selector: 0x2b,
    offset: 0x7ffd1234,
    descriptor: { base: 0, limit: 0xfffff, g: true, dpl: 3, present: true },
    pteAbsent: true,
  },
};

export interface SegState {
  /** null on the opening step, before the selector is read. */
  phase: Phase | null;
  card: Card;
  selector: number;
  offset: number;
  sel: { index: number; ti: number; rpl: number } | null;
  descAddr: number | null;
  descriptor: Descriptor | null;
  effLimit: number | null;
  linear: number | null;
  dir: number | null;
  tbl: number | null;
  pageOff: number | null;
  pdeAddr: number | null;
  ptFrame: number | null;
  pteAddr: number | null;
  frame: number | null;
  physical: number | null;
  fault: 'limit' | 'pte' | null;
  /** Memory accesses so far (descriptor, PDE, PTE, data). */
  accesses: number;
}

export const hx = (v: number, digits = 8) =>
  `0x${(v >>> 0).toString(16).toUpperCase().padStart(digits, '0')}`;

export const splitSelector = (s: number) => ({
  index: (s >>> 3) & 0x1fff,
  ti: (s >>> 2) & 1,
  rpl: s & 3,
});

export const effectiveLimit = (d: Descriptor) => (d.g ? d.limit * 4096 + 4095 : d.limit);

export const linearOf = (d: Descriptor, offset: number) => (d.base + offset) >>> 0;

export const splitLinear = (lin: number) => ({
  dir: lin >>> 22,
  tbl: (lin >>> 12) & 0x3ff,
  pageOff: lin & 0xfff,
});

/** Synthetic table contents: the frame of the page table for a directory index … */
export const ptFrameOf = (dir: number) => 0x200 + dir;
/** … and the data frame for a (directory, table) pair. */
export const dataFrameOf = (dir: number, tbl: number) =>
  0x1000 + ((((dir << 10) | tbl) * 7) % 0xe00);

export function simulate(scenario: ScenarioId): Trace<SegState, StringKey> {
  const cfg = CONFIGS[scenario];
  const d = cfg.descriptor;
  const sel = splitSelector(cfg.selector);
  const base: SegState = {
    phase: null,
    card: 'logical',
    selector: cfg.selector,
    offset: cfg.offset,
    sel: null,
    descAddr: null,
    descriptor: null,
    effLimit: null,
    linear: null,
    dir: null,
    tbl: null,
    pageOff: null,
    pdeAddr: null,
    ptFrame: null,
    pteAddr: null,
    frame: null,
    physical: null,
    fault: null,
    accesses: 0,
  };
  const steps: Step<SegState, StringKey>[] = [];
  let s = base;
  const push = (
    patch: Partial<SegState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };

  push({}, 'step.start', { sel: hx(cfg.selector, 4), off: hx(cfg.offset) }, []);
  push(
    { phase: 'selector', sel },
    'step.selector',
    { sel: hx(cfg.selector, 4), index: sel.index, ti: sel.ti, rpl: sel.rpl },
    ['sel'],
  );
  const descAddr = GDT_BASE + sel.index * 8;
  push(
    { phase: 'descriptor', card: 'segment', descAddr, descriptor: d, accesses: 1 },
    'step.descriptor',
    {
      index: sel.index,
      addr: hx(descAddr),
      base: hx(d.base),
      limit: hx(d.limit, 5),
      g: d.g ? 1 : 0,
      dpl: d.dpl,
    },
    ['fetch'],
  );
  const eff = effectiveLimit(d);
  if (cfg.offset > eff) {
    push(
      { effLimit: eff, fault: 'limit', phase: 'fault' },
      'step.limitFault',
      { off: hx(cfg.offset), eff: hx(eff) },
      ['limit-check', 'limit-fault'],
    );
    return steps;
  }
  push({ effLimit: eff }, 'step.limitOk', { off: hx(cfg.offset), eff: hx(eff), g: d.g ? 1 : 0 }, [
    'limit-check',
  ]);
  const lin = linearOf(d, cfg.offset);
  push(
    { phase: 'linear', card: 'linear', linear: lin },
    'step.linear',
    { base: hx(d.base), off: hx(cfg.offset), lin: hx(lin) },
    ['linear'],
  );
  const { dir, tbl, pageOff } = splitLinear(lin);
  push(
    { phase: 'paging', card: 'paging', dir, tbl, pageOff },
    'step.split',
    { lin: hx(lin), dir, tbl, off: hx(pageOff, 3) },
    ['split'],
  );
  const pdeAddr = CR3 + dir * 4;
  const ptFrame = ptFrameOf(dir);
  push(
    { pdeAddr, ptFrame, accesses: 2 },
    'step.pde',
    { dir, addr: hx(pdeAddr), pt: hx(ptFrame, 3) },
    ['pde'],
  );
  const pteAddr = ptFrame * 4096 + tbl * 4;
  if (cfg.pteAbsent) {
    push(
      { pteAddr, fault: 'pte', phase: 'fault', accesses: 3 },
      'step.pteFault',
      { tbl, addr: hx(pteAddr) },
      ['pte', 'pte-fault'], // the PTE is read (third access) before its present bit fails
    );
    return steps;
  }
  const frame = dataFrameOf(dir, tbl);
  push(
    { pteAddr, frame, accesses: 3 },
    'step.pte',
    { tbl, addr: hx(pteAddr), frame: hx(frame, 3) },
    ['pte'],
  );
  const physical = frame * 4096 + pageOff;
  push(
    { card: 'physical', physical },
    'step.physical',
    { frame: hx(frame, 3), off: hx(pageOff, 3), pa: hx(physical) },
    ['combine'],
  );
  push({ accesses: 4 }, 'step.access', { pa: hx(physical), n: 4 }, ['access']);
  return steps;
}
