import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Base-and-limit address translation. Physical memory has MEM units: the operating system occupies
 * [0, OS_END) and another process Q sits at [Q_START, MEM). Process P owns [base, base + limit).
 * Each logical address is first compared with `limit` (unsigned), and only then base is added: the
 * check is on the logical address, before relocation.
 * Ops: a number is a logical address P uses; `base N` is the OS moving P (it copies the memory and
 * reloads the base register in kernel mode), which P cannot notice.
 */

export const MEM = 1000;
export const OS_END = 100;
export const Q_START = 900;
export const MAX_OPS = 16;
export const LIMITS = {
  base: [OS_END, Q_START - 1],
  limit: [1, Q_START - OS_END],
  address: [0, 2000],
} as const;

export type Op = { kind: 'access'; addr: number } | { kind: 'move'; base: number };

export interface MmuInput {
  base: number;
  limit: number;
  ops: Op[];
}

export type Stage = 'idle' | 'issue' | 'compare' | 'ok' | 'trap' | 'move' | 'ignored';

export interface MmuState {
  index: number;
  stage: Stage;
  op: Op | null;
  base: number;
  limit: number;
  /** Logical address under translation, and its physical image when it is legal. */
  logical: number | null;
  physical: number | null;
  /** On a trap: where base + logical would have landed had the hardware let it through. */
  attempted: number | null;
  ok: number;
  traps: number;
  moves: number;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isNaN(v) ? lo : Math.round(v)));

/** Keeps [base, base+limit) inside the user area: the limit is kept, the base moves down if needed. */
export function fit(base: number, limit: number): { base: number; limit: number } {
  const l = clampInt(limit, ...LIMITS.limit);
  const b = clampInt(base, LIMITS.base[0], Q_START - l);
  return { base: b, limit: l };
}

export function normalize(input: MmuInput): MmuInput {
  const { base, limit } = fit(input?.base ?? OS_END, input?.limit ?? 1);
  return {
    base,
    limit,
    // A move is clamped like the initial base, so the text box shows where P really goes.
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): Op =>
      o?.kind === 'move'
        ? { kind: 'move', base: fit(o.base, limit).base }
        : {
            kind: 'access',
            addr: clampInt((o as { addr?: number })?.addr ?? 0, ...LIMITS.address),
          },
    ),
  };
}

/** "0, 150, 200, base 600, 50" */
export function parseOps(text: string): Op[] {
  const out: Op[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const s = g.trim();
    let m: RegExpExecArray | null;
    if ((m = /^(?:base|move)\s+(\d+)$/i.exec(s))) out.push({ kind: 'move', base: Number(m[1]) });
    else if (/^\d+$/.test(s)) out.push({ kind: 'access', addr: Number(s) });
  }
  return out;
}

export function formatOps(ops: Op[]): string {
  // i18n-ok: written back into the input box, which parses commas
  return ops.map((o) => (o.kind === 'move' ? `base ${o.base}` : String(o.addr))).join(', ');
}

export function simulate(raw: MmuInput): Trace<MmuState, StringKey> {
  const input = normalize(raw);
  let s: MmuState = {
    index: -1,
    stage: 'idle',
    op: null,
    base: input.base,
    limit: input.limit,
    logical: null,
    physical: null,
    attempted: null,
    ok: 0,
    traps: 0,
    moves: 0,
  };
  const steps: Step<MmuState, StringKey>[] = [];
  const push = (
    patch: Partial<MmuState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  push({}, 'step.start', { base: s.base, limit: s.limit, end: s.base + s.limit - 1 }, []);

  input.ops.forEach((op, index) => {
    const common = { index, op, logical: null, physical: null, attempted: null };
    if (op.kind === 'move') {
      const { base } = fit(op.base, s.limit);
      if (base === s.base) {
        push({ ...common, stage: 'ignored' }, 'step.sameBase', { base }, []);
        return;
      }
      push(
        { ...common, stage: 'move', base, moves: s.moves + 1 },
        s.limit === 1 ? 'step.moveOne' : 'step.move',
        { from: s.base, to: base, size: s.limit },
        ['move'],
      );
      return;
    }
    push({ ...common, stage: 'issue', logical: op.addr }, 'step.issue', { a: op.addr }, ['issue']);
    if (op.addr < s.limit) {
      push({ stage: 'compare' }, 'step.compareOk', { a: op.addr, limit: s.limit }, ['check']);
      const p = s.base + op.addr;
      push({ stage: 'ok', physical: p, ok: s.ok + 1 }, 'step.ok', { a: op.addr, base: s.base, p }, [
        'relocate',
      ]);
    } else {
      push({ stage: 'compare' }, 'step.compareBad', { a: op.addr, limit: s.limit }, ['check']);
      push(
        { stage: 'trap', traps: s.traps + 1, attempted: s.base + op.addr },
        'step.trap',
        { a: op.addr },
        ['trap'],
      );
    }
  });
  push(
    { stage: 'idle', op: null, logical: null, physical: null, attempted: null },
    'step.done',
    {},
    [],
  );
  return steps;
}
