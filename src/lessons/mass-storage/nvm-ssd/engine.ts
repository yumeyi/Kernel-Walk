import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * A tiny SSD: 4 flash blocks × 4 pages = 16 physical pages, exposing 12 logical pages (25% of the
 * flash is over-provisioning, which gives garbage collection room to work).
 * Flash rules modeled: a page can be programmed only when erased (free); pages of a block are
 * programmed in order; erasing works on a whole block. So an overwrite goes to a NEW page and the old
 * copy becomes invalid (the flash translation layer (FTL) keeps the logical → physical map).
 * Garbage collection (greedy): when the last erased block is about to become the write block, pick
 * the block with the fewest valid pages, copy its valid pages into the write block, erase it.
 * Wear leveling, both kinds: (dynamic) when choosing an erased block to write into, prefer the one
 * with the fewest erases; (static) when erase counts drift apart (spread ≥ 2), GC recycles the
 * least-worn block, whose cold data moves into the more-worn erased block. Without wear leveling the
 * lowest block number is used and GC is purely greedy.
 */

export const BLOCKS = 4;
export const PAGES_PER_BLOCK = 4;
export const PHYSICAL = BLOCKS * PAGES_PER_BLOCK;
export const LOGICAL = 12;
export const MAX_OPS = 40;

export type Op =
  { kind: 'write'; lpn: number } | { kind: 'read'; lpn: number } | { kind: 'trim'; lpn: number };

export interface SsdInput {
  ops: Op[];
  wear: boolean;
}

export type PageKind = 'free' | 'valid' | 'invalid';
export interface PageState {
  kind: PageKind;
  /** Logical page stored (valid) or that was stored (invalid). */
  lpn: number | null;
}

export type Stage =
  | 'idle'
  | 'request'
  | 'program'
  | 'gc'
  | 'copy'
  | 'erase'
  | 'newBlock'
  | 'trim'
  | 'read'
  | 'ignored';

export interface Stats {
  hostWrites: number;
  programs: number;
  erases: number;
  gcRuns: number;
  reads: number;
  trims: number;
}

export interface SsdState {
  index: number;
  stage: Stage;
  op: Op | null;
  pages: PageState[];
  map: (number | null)[];
  active: number;
  erases: number[];
  stats: Stats;
  /** Physical page involved in this step, for highlighting. */
  focus: number | null;
  /** Block being collected, or null. */
  victim: number | null;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isNaN(v) ? lo : Math.round(v)));

export function normalize(input: SsdInput): SsdInput {
  return {
    wear: !!input?.wear,
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): Op => {
      const lpn = clampInt((o as { lpn?: number })?.lpn ?? 0, 0, LOGICAL - 1);
      return o?.kind === 'read'
        ? { kind: 'read', lpn }
        : o?.kind === 'trim'
          ? { kind: 'trim', lpn }
          : { kind: 'write', lpn };
    }),
  };
}

/** "w0 w1 w0 t1 r2" (also "write 3", "trim:3", "read3"; separators are spaces, commas or semicolons). */
export function parseOps(text: string): Op[] {
  const out: Op[] = [];
  // Scan instead of splitting on whitespace, so "write 3" stays one operation.
  for (const m of text.matchAll(
    /(?<![a-z0-9])(write|read|trim|w|r|t)\s*:?\s*(\d+)(?![a-z0-9])/gi,
  )) {
    {
      const c = m[1]!.toLowerCase()[0];
      const lpn = Number(m[2]);
      out.push(
        c === 'w'
          ? { kind: 'write', lpn }
          : c === 'r'
            ? { kind: 'read', lpn }
            : { kind: 'trim', lpn },
      );
    }
  }
  return out;
}

export function formatOps(ops: Op[]): string {
  return ops
    .map((o) => `${o.kind === 'write' ? 'w' : o.kind === 'read' ? 'r' : 't'}${o.lpn}`)
    .join(' ');
}

export function writeAmplification(s: SsdState): number {
  return s.stats.hostWrites === 0 ? 1 : s.stats.programs / s.stats.hostWrites;
}

export function simulate(raw: SsdInput): Trace<SsdState, StringKey> {
  const input = normalize(raw);
  const pages: PageState[] = Array.from({ length: PHYSICAL }, () => ({ kind: 'free', lpn: null }));
  const map: (number | null)[] = Array.from({ length: LOGICAL }, () => null);
  const erases = Array.from({ length: BLOCKS }, () => 0);
  let active = 0;
  let s: SsdState = {
    index: -1,
    stage: 'idle',
    op: null,
    pages: [],
    map: [],
    active: 0,
    erases: [],
    stats: { hostWrites: 0, programs: 0, erases: 0, gcRuns: 0, reads: 0, trims: 0 },
    focus: null,
    victim: null,
  };
  const steps: Step<SsdState, StringKey>[] = [];
  const push = (
    patch: Partial<SsdState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = {
      ...s,
      ...patch,
      pages: pages.map((p) => ({ ...p })),
      map: map.slice(),
      active,
      erases: erases.slice(),
    };
    Object.freeze(s.pages);
    Object.freeze(s.map);
    Object.freeze(s.erases);
    Object.freeze(s.stats);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };

  const blockOf = (p: number) => Math.floor(p / PAGES_PER_BLOCK);
  const blockRange = (b: number) =>
    Array.from({ length: PAGES_PER_BLOCK }, (_, i) => b * PAGES_PER_BLOCK + i);
  const firstFree = (b: number) => blockRange(b).find((p) => pages[p]!.kind === 'free') ?? -1;
  const validCount = (b: number) => blockRange(b).filter((p) => pages[p]!.kind === 'valid').length;
  const isErased = (b: number) => blockRange(b).every((p) => pages[p]!.kind === 'free');
  const stat = (d: Partial<Record<keyof Stats, number>>): Stats => {
    const n = { ...s.stats };
    for (const k of Object.keys(d) as (keyof Stats)[]) n[k] += d[k]!;
    return n;
  };
  const pickErased = (list: number[]) =>
    list.slice().sort((a, b) => (input.wear ? erases[a]! - erases[b]! : 0) || a - b)[0]!;

  push(
    {},
    'step.start',
    { blocks: BLOCKS, ppb: PAGES_PER_BLOCK, logical: LOGICAL, physical: PHYSICAL },
    [],
  );

  const invalidate = (lpn: number) => {
    const old = map[lpn];
    if (old !== null && old !== undefined) {
      pages[old] = { kind: 'invalid', lpn };
      map[lpn] = null;
    }
  };

  /** Makes sure the active block has a free page, running garbage collection when needed. */
  const ensureWritable = () => {
    let guard = 0;
    while (firstFree(active) < 0 && guard++ < 8) {
      const erased = Array.from({ length: BLOCKS }, (_, b) => b).filter(
        (b) => b !== active && isErased(b),
      );
      if (erased.length >= 2) {
        active = pickErased(erased);
        push(
          { stage: 'newBlock', focus: active * PAGES_PER_BLOCK },
          'step.newBlock',
          { b: active, e: erases[active]! },
          ['newblock', input.wear ? 'newblock-level' : 'newblock-first'],
        );
        break;
      }
      // Only one erased block left: collect garbage into it so a new erased block appears.
      if (erased.length === 0) break; // an erased reserve block always exists (GC restores it each round); this only keeps the loop total
      const target = erased[0]!;
      active = target;
      const cands = Array.from({ length: BLOCKS }, (_, b) => b).filter((b) => b !== target);
      const spread = Math.max(...erases) - Math.min(...erases);
      // Static wear leveling: when erase counts drift apart, recycle the least-worn block (it holds
      // cold data that never changes) so that the worn-out blocks get a rest.
      const leveling = input.wear && spread >= 2;
      const greedy = cands.slice().sort((a, b) => validCount(a) - validCount(b) || a - b)[0]!;
      const victim = leveling
        ? cands
            .slice()
            .sort((a, b) => erases[a]! - erases[b]! || validCount(a) - validCount(b) || a - b)[0]!
        : greedy;
      const validPages = blockRange(victim).filter((p) => pages[p]!.kind === 'valid');
      push(
        { stage: 'gc', victim, stats: stat({ gcRuns: 1 }), focus: null },
        !leveling ? 'step.gcStart' : victim !== greedy ? 'step.gcLevel' : 'step.gcLevelSame',
        {
          v: victim,
          valid: validPages.length,
          dead: blockRange(victim).filter((p) => pages[p]!.kind === 'invalid').length,
          b: target,
        },
        ['gc', leveling ? 'gc-level' : 'gc-greedy'],
      );
      for (const p of validPages) {
        const lpn = pages[p]!.lpn!;
        const dst = firstFree(target);
        pages[p] = { kind: 'invalid', lpn };
        pages[dst] = { kind: 'valid', lpn };
        map[lpn] = dst;
        push(
          { stage: 'copy', victim, focus: dst, stats: stat({ programs: 1 }) },
          'step.gcCopy',
          { lpn, from: p, to: dst },
          ['copy'],
        );
      }
      for (const p of blockRange(victim)) pages[p] = { kind: 'free', lpn: null };
      erases[victim]!++;
      push(
        { stage: 'erase', victim, focus: null, stats: stat({ erases: 1 }) },
        'step.erase',
        { v: victim, n: erases[victim]! },
        ['erase'],
      );
    }
  };

  input.ops.forEach((op, index) => {
    const common = { index, op, focus: null, victim: null };
    if (op.kind === 'read') {
      const p = map[op.lpn];
      if (p === null || p === undefined) {
        push({ ...common, stage: 'ignored' }, 'step.readNone', { lpn: op.lpn }, ['read-none']);
        return;
      }
      push(
        { ...common, stage: 'read', focus: p, stats: stat({ reads: 1 }) },
        'step.read',
        { lpn: op.lpn, p },
        ['read'],
      );
      return;
    }
    if (op.kind === 'trim') {
      const p = map[op.lpn];
      if (p === null || p === undefined) {
        push({ ...common, stage: 'ignored' }, 'step.trimNone', { lpn: op.lpn }, ['trim-none']);
        return;
      }
      invalidate(op.lpn);
      push(
        { ...common, stage: 'trim', focus: p, stats: stat({ trims: 1 }) },
        'step.trim',
        { lpn: op.lpn, p },
        ['trim'],
      );
      return;
    }
    // write
    const old = map[op.lpn];
    invalidate(op.lpn);
    push(
      { ...common, stage: 'request', focus: old ?? null },
      old === null || old === undefined ? 'step.writeNew' : 'step.writeOver',
      { lpn: op.lpn, old: old ?? 0 },
      ['write'],
    );
    ensureWritable();
    const dst = firstFree(active);
    if (dst < 0) return; // unreachable: each GC round restores the reserve, so a free page exists
    pages[dst] = { kind: 'valid', lpn: op.lpn };
    map[op.lpn] = dst;
    push(
      { stage: 'program', focus: dst, victim: null, stats: stat({ hostWrites: 1, programs: 1 }) },
      'step.program',
      { lpn: op.lpn, p: dst, b: blockOf(dst) },
      ['program'],
    );
  });
  push({ stage: 'idle', op: null, focus: null, victim: null }, 'step.done', {}, []);
  return steps;
}
