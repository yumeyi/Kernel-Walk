import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Copy-on-write with a parent (A) and an optional child (B). The address space has 6 pages:
 * 0–1 code (read-only, executable), 2–3 initialized data (read/write), 4–5 anonymous heap that has
 * not been touched yet (zero-fill-on-demand). Physical memory has 8 frames, each with a
 * reference count. An operation script drives everything: fork, exit, and reads/writes.
 *
 * Simplified: no TLB, no swapping; a read of an untouched heap page allocates a private zero page
 * (Linux maps one shared zero page read-only instead; a later write then takes the copy path).
 */

export const PAGES = 6;
export const FRAMES = 8;
export const MAX_OPS = 16;
export const CODE_PAGES = 2;

export type Pid = 'A' | 'B';
export type Op =
  | { kind: 'fork' }
  | { kind: 'exit'; pid: Pid }
  | { kind: 'access'; pid: Pid; write: boolean; page: number };

export interface CowInput {
  ops: Op[];
}

export interface Pte {
  mapped: boolean;
  frame: number | null;
  /** The hardware write-permission bit. */
  writable: boolean;
  /** OS flag: the page is shared copy-on-write (a write fault means “copy”, not “error”). */
  cow: boolean;
}

export type Stage =
  | 'idle'
  | 'access'
  | 'ok'
  | 'cow-fault'
  | 'copied'
  | 'reused'
  | 'zero-fault'
  | 'zero-filled'
  | 'segv'
  | 'fork'
  | 'exit'
  | 'ignored'
  | 'oom';

export interface Stats {
  faults: number;
  copies: number;
  zeroFills: number;
  /** Pages an eager fork would have copied, summed over all forks. */
  eagerCopies: number;
}

export interface CowState {
  index: number;
  stage: Stage;
  op: Op | null;
  A: Pte[] | null;
  B: Pte[] | null;
  /** Reference count per frame (number of page-table entries that map it). */
  refs: number[];
  /** The page and frames involved in the current operation, for highlighting. */
  focus: { pid: Pid; page: number } | null;
  from: number | null;
  to: number | null;
  stats: Stats;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(input: CowInput): CowInput {
  return {
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): Op => {
      if (o?.kind === 'fork') return { kind: 'fork' };
      if (o?.kind === 'exit') return { kind: 'exit', pid: o.pid === 'B' ? 'B' : 'A' };
      const a = o as Extract<Op, { kind: 'access' }> | undefined;
      return {
        kind: 'access',
        pid: a?.pid === 'B' ? 'B' : 'A',
        write: !!a?.write,
        page: clampInt(a?.page ?? 0, 0, PAGES - 1),
      };
    }),
  };
}

/** Parses "fork, exit B, A:W:2, B R 3"; unparsable groups are skipped. */
export function parseOps(text: string): Op[] {
  const out: Op[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const s = g.trim();
    if (/^fork$/i.test(s)) {
      out.push({ kind: 'fork' });
      continue;
    }
    const e = /^exit\s*[: ]\s*([ab])$/i.exec(s);
    if (e) {
      out.push({ kind: 'exit', pid: e[1]!.toUpperCase() as Pid });
      continue;
    }
    const m = /^([ab])\s*[: ]\s*([rw])\s*[: ]\s*(\d+)$/i.exec(s);
    if (m)
      out.push({
        kind: 'access',
        pid: m[1]!.toUpperCase() as Pid,
        write: m[2]!.toUpperCase() === 'W',
        page: Number(m[3]),
      });
  }
  return out;
}

export function formatOps(ops: Op[]): string {
  return (
    ops
      .map((o) =>
        o.kind === 'fork'
          ? 'fork'
          : o.kind === 'exit'
            ? `exit ${o.pid}`
            : `${o.pid}:${o.write ? 'W' : 'R'}:${o.page}`,
      )
      // i18n-ok: written back into the input box, which parses commas
      .join(', ')
  );
}

const initialA = (): Pte[] =>
  Array.from({ length: PAGES }, (_, p) =>
    p < CODE_PAGES + 2
      ? { mapped: true, frame: p, writable: p >= CODE_PAGES, cow: false }
      : { mapped: false, frame: null, writable: true, cow: false },
  );

export const usedFrames = (refs: readonly number[]) => refs.filter((r) => r > 0).length;

/**
 * The Predict answer for step `i` (the outcome of the access shown at step i − 1), or null when
 * there is no question. A fault that ends in OOM asks nothing: no option describes it (Fix16
 * L-U16-06).
 */
export function predictAnswer(
  trace: Trace<CowState, StringKey>,
  i: number,
): 'ok' | 'zero' | 'cow' | 'segv' | null {
  const st = trace[i]?.state;
  const next = trace[i + 1]?.state.stage;
  if (!st || next === 'oom') return null;
  if (st.stage === 'ok') return 'ok';
  if (st.stage === 'zero-fault') return 'zero';
  if (st.stage === 'cow-fault') return next === 'segv' ? 'segv' : 'cow';
  return null;
}

export function simulate(raw: CowInput): Trace<CowState, StringKey> {
  const input = normalize(raw);
  let s: CowState = {
    index: -1,
    stage: 'idle',
    op: null,
    A: initialA(),
    B: null,
    refs: Array.from({ length: FRAMES }, (_, f) => (f < CODE_PAGES + 2 ? 1 : 0)),
    focus: null,
    from: null,
    to: null,
    stats: { faults: 0, copies: 0, zeroFills: 0, eagerCopies: 0 },
  };
  const steps: Step<CowState, StringKey>[] = [];
  const push = (
    patch: Partial<CowState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    // Snapshots are immutable by contract; freezing makes an accidental mutation fail loudly.
    for (const a of [s.A, s.B, s.refs]) if (a) Object.freeze(a);
    Object.freeze(s.stats);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const setPte = (pid: Pid, page: number, e: Partial<Pte>): Pte[] =>
    s[pid]!.map((x, i) => (i === page ? { ...x, ...e } : x));
  const table = (pid: Pid, t: Pte[] | null): Partial<CowState> =>
    pid === 'A' ? { A: t } : { B: t };
  const setRef = (f: number, d: number) => s.refs.map((r, i) => (i === f ? r + d : r));
  const free = () => s.refs.findIndex((r) => r === 0);

  push({}, 'step.start', { pages: PAGES, frames: FRAMES }, []);

  input.ops.forEach((op, index) => {
    const common = { index, op, from: null, to: null, focus: null };
    if (op.kind === 'fork') {
      if (!s.A || s.B) {
        push({ ...common, stage: 'ignored' }, 'step.ignoreFork', {}, []);
        return;
      }
      const shared = s.A.filter((e) => e.mapped);
      // A page is “private data” if it is writable now or was made COW by an earlier fork.
      const eager = s.A.filter((e) => e.mapped && (e.writable || e.cow)).length;
      const makeCow = (e: Pte): Pte =>
        e.mapped && e.writable ? { ...e, writable: false, cow: true } : e;
      let refs = s.refs;
      for (const e of shared) refs = refs.map((r, f) => (f === e.frame ? r + 1 : r));
      const a = s.A.map(makeCow);
      push(
        {
          ...common,
          stage: 'fork',
          A: a,
          B: a.map((e) => ({ ...e })),
          refs,
          stats: { ...s.stats, eagerCopies: s.stats.eagerCopies + eager },
        },
        'step.fork',
        { shared: shared.length, cow: eager, code: shared.length - eager },
        ['fork'],
      );
      return;
    }
    if (op.kind === 'exit') {
      const t = s[op.pid];
      if (!t) {
        push({ ...common, stage: 'ignored' }, 'step.ignoreProc', { pid: op.pid }, []);
        return;
      }
      let refs = s.refs;
      for (const e of t) if (e.mapped) refs = refs.map((r, f) => (f === e.frame ? r - 1 : r));
      const freed = usedFrames(s.refs) - usedFrames(refs);
      push(
        { ...common, stage: 'exit', ...table(op.pid, null), refs },
        'step.exit',
        { pid: op.pid, freed },
        ['exit'],
      );
      return;
    }
    // memory access
    const { pid, write, page } = op;
    const mine = s[pid];
    if (!mine) {
      push({ ...common, stage: 'ignored' }, 'step.ignoreProc', { pid }, []);
      return;
    }
    const focus = { pid, page };
    const e = mine[page]!;
    push(
      { ...common, stage: 'access', focus },
      write ? 'step.accessW' : 'step.accessR',
      { pid, p: page },
      ['access'],
    );
    if (e.mapped && (!write || e.writable)) {
      push(
        { stage: 'ok', to: e.frame },
        write ? 'step.okW' : 'step.okR',
        { pid, p: page, f: e.frame! },
        ['ok'],
      );
      return;
    }
    if (!e.mapped) {
      const f = free();
      push(
        { stage: 'zero-fault', stats: { ...s.stats, faults: s.stats.faults + 1 } },
        'step.zeroFault',
        { pid, p: page },
        ['raise', 'zero'],
      );
      if (f < 0) {
        push({ stage: 'oom' }, 'step.oom', {}, ['zero']);
        return;
      }
      push(
        {
          stage: 'zero-filled',
          ...table(pid, setPte(pid, page, { mapped: true, frame: f, writable: true, cow: false })),
          refs: setRef(f, 1),
          to: f,
          stats: { ...s.stats, zeroFills: s.stats.zeroFills + 1 },
        },
        'step.zeroFill',
        { pid, p: page, f },
        ['zero-map'],
      );
      return;
    }
    // mapped but read-only and the access is a write
    push(
      // no frame is a copy source yet: the handler may still refuse, reuse the frame or run out
      { stage: 'cow-fault', stats: { ...s.stats, faults: s.stats.faults + 1 } },
      'step.cowFault',
      { pid, p: page, f: e.frame!, n: s.refs[e.frame!]! },
      // the flag check only: the reference count is looked at on the next step (copy / reuse)
      ['raise', 'fault-check'],
    );
    if (!e.cow) {
      push({ stage: 'segv' }, 'step.segv', { pid, p: page }, ['segv']);
      // SIGSEGV's default action kills the process: kill() ends in process_exit(), so its entries
      // go and its frames are released like an exit (Fix16 M-U16-01); later operations on it are
      // ignored because it no longer exists.
      const dead = s[pid]!;
      let refs = s.refs;
      for (const x of dead) if (x.mapped) refs = refs.map((r, f) => (f === x.frame ? r - 1 : r));
      push(
        { stage: 'exit', ...table(pid, null), refs },
        'step.killed',
        { pid, freed: usedFrames(s.refs) - usedFrames(refs) },
        ['exit'],
      );
      return;
    }
    const old = e.frame!;
    if (s.refs[old]! > 1) {
      const f = free();
      if (f < 0) {
        push({ stage: 'oom' }, 'step.oom', {}, ['fault-shared', 'copy-alloc']); // alloc_frame() found nothing
        return;
      }
      push(
        {
          stage: 'copied',
          ...table(pid, setPte(pid, page, { frame: f, writable: true, cow: false })),
          refs: setRef(f, 1).map((r, i) => (i === old ? r - 1 : r)),
          from: old,
          to: f,
          stats: { ...s.stats, copies: s.stats.copies + 1 },
        },
        'step.copy',
        { pid, p: page, from: old, f, n: s.refs[old]! - 1 },
        ['fault-shared', 'copy-alloc', 'copy', 'restart'],
      );
    } else {
      push(
        {
          stage: 'reused',
          ...table(pid, setPte(pid, page, { writable: true, cow: false })),
          to: old,
        },
        'step.reuse',
        { pid, p: page, f: old },
        ['fault-shared', 'reuse', 'restart'],
      );
    }
    // the retried write completes; the copy arrow and the copy-source badge are not current any more
    push({ stage: 'ok', from: null }, 'step.restart', { pid, p: page }, ['access', 'ok']);
  });
  push({ stage: 'idle', op: null, focus: null, from: null, to: null }, 'step.done', {}, []);
  return steps;
}
