import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * RAID with 4 stripes and small integer blocks (0–15) so that parity is easy to follow.
 *   raid0  striping, no redundancy
 *   raid1  two disks, mirrored
 *   raid10 striped mirrors: pairs (0,1) (2,3) …
 *   raid5  one parity block per stripe (XOR), rotating over the disks
 *   raid6  two parity blocks per stripe: P = XOR, Q = Σ gᶦ·dᶦ over GF(16) (g = 2, x⁴ + x + 1)
 * Every operation counts disk I/Os. A small write on a healthy RAID 5/6 uses read-modify-write:
 * read the old data and old parity, compute new parity, write data and parity (4 I/Os for RAID 5,
 * 6 for RAID 6). With failed disks, parity stripes are recomputed from the surviving blocks.
 * Rebuild after `replace` reconstructs each stripe of the new disk; RAID 6 solves for up to two
 * unknown data blocks by exhaustive search over the 16 possible values (fine at this size).
 */

export const STRIPES = 4;
export const MAX_OPS = 16;
export const LEVELS = ['raid0', 'raid1', 'raid5', 'raid6', 'raid10'] as const;
export type Level = (typeof LEVELS)[number];

export const DISK_RANGE: Record<Level, readonly number[]> = {
  raid0: [3, 4, 5, 6],
  raid1: [2],
  raid5: [3, 4, 5, 6],
  raid6: [4, 5, 6],
  raid10: [4, 6],
};

export type Op =
  | { kind: 'write'; lbn: number; value: number }
  | { kind: 'read'; lbn: number }
  | { kind: 'fail'; disk: number }
  | { kind: 'replace'; disk: number };

export interface RaidInput {
  level: Level;
  disks: number;
  ops: Op[];
}

export type CellKind = 'data' | 'P' | 'Q';
export interface Cell {
  kind: CellKind;
  /** Logical block number for data cells. */
  lbn: number | null;
  /** Block contents, or null when the disk failed / the block is not rebuilt yet. */
  value: number | null;
}

export type Stage =
  | 'idle'
  | 'request'
  | 'read'
  | 'compute'
  | 'write'
  | 'fail'
  | 'rebuild'
  | 'lost'
  | 'ok'
  | 'ignored';

export interface Stats {
  reads: number;
  writes: number;
}

export interface RaidState {
  index: number;
  stage: Stage;
  op: Op | null;
  level: Level;
  disks: number;
  /** cells[disk][stripe] */
  cells: Cell[][];
  failed: boolean[];
  /** Data can no longer be fully recovered. */
  lost: boolean;
  stats: Stats;
  /** I/Os issued in this step (0 / 0 when the step does no disk I/O). */
  last: { reads: number; writes: number };
  reading: [number, number][];
  writing: [number, number][];
  /** Value a read returned, or the parity computation result. */
  result: number | null;
  /** Replacement disk being rebuilt (the array stays vulnerable until it is done). */
  rebuilding: number | null;
}

// ---- GF(16) arithmetic for the Q parity
const gfMul = (a: number, b: number): number => {
  let r = 0;
  let x = a;
  let y = b;
  while (y) {
    if (y & 1) r ^= x;
    x <<= 1;
    if (x & 16) x ^= 0x13;
    y >>= 1;
  }
  return r;
};
const gPow = (i: number): number => {
  let v = 1;
  for (let k = 0; k < i; k++) v = gfMul(v, 2);
  return v;
};

export const dataCols = (level: Level, n: number): number =>
  level === 'raid0'
    ? n
    : level === 'raid1'
      ? 1
      : level === 'raid10'
        ? n / 2
        : level === 'raid5'
          ? n - 1
          : n - 2;

export const totalBlocks = (level: Level, n: number) => STRIPES * dataCols(level, n);

interface Slot {
  kind: CellKind;
  col: number;
}
/** What each disk holds in a stripe. */
export function layout(level: Level, n: number, stripe: number): Slot[] {
  switch (level) {
    case 'raid0':
      return Array.from({ length: n }, (_, d) => ({ kind: 'data', col: d }));
    case 'raid1':
      return Array.from({ length: n }, () => ({ kind: 'data', col: 0 }));
    case 'raid10':
      return Array.from({ length: n }, (_, d) => ({ kind: 'data', col: Math.floor(d / 2) }));
    case 'raid5': {
      const p = n - 1 - (stripe % n);
      let c = 0;
      return Array.from({ length: n }, (_, d) =>
        d === p ? { kind: 'P', col: -1 } : { kind: 'data', col: c++ },
      );
    }
    case 'raid6': {
      const p = n - 1 - (stripe % n);
      const q = (p + 1) % n;
      let c = 0;
      return Array.from({ length: n }, (_, d) =>
        d === p
          ? { kind: 'P', col: -1 }
          : d === q
            ? { kind: 'Q', col: -1 }
            : { kind: 'data', col: c++ },
      );
    }
  }
}

const initialValue = (lbn: number) => (lbn * 5 + 3) % 16;

export function parityOf(level: Level, data: number[]): { p: number; q: number } {
  let p = 0;
  let q = 0;
  data.forEach((d, i) => {
    p ^= d;
    if (level === 'raid6') q ^= gfMul(gPow(i), d);
  });
  return { p, q };
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isNaN(v) ? lo : Math.round(v)));

export function normalize(input: RaidInput): RaidInput {
  const level: Level = (LEVELS as readonly string[]).includes(input?.level) ? input.level : 'raid5';
  const allowed = DISK_RANGE[level];
  const want = clampInt(input?.disks ?? allowed[0]!, allowed[0]!, allowed[allowed.length - 1]!);
  const disks = allowed.includes(want)
    ? want
    : (allowed.find((d) => d >= want) ?? allowed[allowed.length - 1]!);
  const total = totalBlocks(level, disks);
  return {
    level,
    disks,
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): Op => {
      switch (o?.kind) {
        case 'read':
          return { kind: 'read', lbn: clampInt(o.lbn, 0, total - 1) };
        case 'fail':
          return { kind: 'fail', disk: clampInt(o.disk, 0, disks - 1) };
        case 'replace':
          return { kind: 'replace', disk: clampInt(o.disk, 0, disks - 1) };
        default: {
          const w = o as { lbn?: number; value?: number } | undefined;
          return {
            kind: 'write',
            lbn: clampInt(w?.lbn ?? 0, 0, total - 1),
            value: clampInt(w?.value ?? 0, 0, 15),
          };
        }
      }
    }),
  };
}

/** "w5=9, r3, f2, rb2" (rb = replace and rebuild a failed disk). */
export function parseOps(text: string): Op[] {
  const out: Op[] = [];
  for (const g of text.split(/[,;\s]+/)) {
    let m: RegExpExecArray | null;
    const s = g.trim();
    if ((m = /^w(\d+)[=:](\d+)$/i.exec(s)))
      out.push({ kind: 'write', lbn: Number(m[1]), value: Number(m[2]) });
    else if ((m = /^r(\d+)$/i.exec(s))) out.push({ kind: 'read', lbn: Number(m[1]) });
    else if ((m = /^f(\d+)$/i.exec(s))) out.push({ kind: 'fail', disk: Number(m[1]) });
    else if ((m = /^(?:rb|replace)(\d+)$/i.exec(s)))
      out.push({ kind: 'replace', disk: Number(m[1]) });
  }
  return out;
}

export function formatOps(ops: Op[]): string {
  return ops
    .map((o) =>
      o.kind === 'write'
        ? `w${o.lbn}=${o.value}`
        : o.kind === 'read'
          ? `r${o.lbn}`
          : o.kind === 'fail'
            ? `f${o.disk}`
            : `rb${o.disk}`,
    )
    .join(' ');
}

/**
 * Recovers the blocks of one stripe given the values on each disk (null = unknown).
 * Returns the full set of values or null if the stripe cannot be reconstructed.
 */
export function solveStripe(
  level: Level,
  n: number,
  stripe: number,
  vals: (number | null)[],
): (number | null)[] | null {
  const lay = layout(level, n, stripe);
  const out = vals.slice();
  if (level === 'raid0') return vals.every((v) => v !== null) ? out : null;
  if (level === 'raid1' || level === 'raid10') {
    for (let d = 0; d < n; d++) {
      if (out[d] !== null) continue;
      const mate = level === 'raid1' ? (d === 0 ? 1 : 0) : d % 2 === 0 ? d + 1 : d - 1;
      if (vals[mate] === null) return null;
      out[d] = vals[mate]!;
    }
    return out;
  }
  // parity levels: unknown data columns are found by exhaustive search
  const dc = dataCols(level, n);
  const dataVals: (number | null)[] = Array.from({ length: dc }, () => null);
  let pVal: number | null = null;
  let qVal: number | null = null;
  lay.forEach((slot, d) => {
    if (slot.kind === 'data') dataVals[slot.col] = vals[d]!;
    else if (slot.kind === 'P') pVal = vals[d]!;
    else qVal = vals[d]!;
  });
  const unknown = dataVals.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  const eqs = (pVal !== null ? 1 : 0) + (level === 'raid6' && qVal !== null ? 1 : 0);
  if (unknown.length > eqs) return null;
  const full = dataVals.slice() as number[];
  if (unknown.length > 0) {
    let found = false;
    const total = Math.pow(16, unknown.length);
    for (let c = 0; c < total && !found; c++) {
      let x = c;
      unknown.forEach((u) => {
        full[u] = x % 16;
        x = Math.floor(x / 16);
      });
      const { p, q } = parityOf(level, full);
      if ((pVal === null || p === pVal) && (qVal === null || level !== 'raid6' || q === qVal))
        found = true;
    }
    if (!found) return null;
  }
  const { p, q } = parityOf(level, full);
  lay.forEach((slot, d) => {
    if (out[d] !== null) return;
    out[d] = slot.kind === 'data' ? full[slot.col]! : slot.kind === 'P' ? p : q;
  });
  return out;
}

const NO_IO = Object.freeze({ reads: 0, writes: 0 });

export function simulate(raw: RaidInput): Trace<RaidState, StringKey> {
  const input = normalize(raw);
  const { level, disks: n } = input;
  const dc = dataCols(level, n);

  // initial contents
  const cells: Cell[][] = Array.from({ length: n }, () => []);
  for (let s = 0; s < STRIPES; s++) {
    const lay = layout(level, n, s);
    const data = Array.from({ length: dc }, (_, c) => initialValue(s * dc + c));
    const { p, q } = parityOf(level, data);
    lay.forEach((slot, d) =>
      cells[d]!.push({
        kind: slot.kind,
        lbn: slot.kind === 'data' ? s * dc + slot.col : null,
        value: slot.kind === 'data' ? data[slot.col]! : slot.kind === 'P' ? p : q,
      }),
    );
  }
  const failed = Array.from({ length: n }, () => false);
  let lost = false;
  const steps: Step<RaidState, StringKey>[] = [];
  let s: RaidState = {
    index: -1,
    stage: 'idle',
    op: null,
    level,
    disks: n,
    cells: [],
    failed: [],
    lost: false,
    stats: { reads: 0, writes: 0 },
    last: { reads: 0, writes: 0 },
    reading: [],
    writing: [],
    result: null,
    rebuilding: null,
  };
  const push = (
    patch: Partial<RaidState>,
    key: StringKey,
    params: Record<string, string | number | readonly (string | number)[]>,
    marks: string[],
  ) => {
    s = {
      ...s,
      ...patch,
      last: patch.last ?? NO_IO,
      cells: cells.map((col) => col.map((c) => ({ ...c }))),
      failed: failed.slice(),
      lost,
    };
    Object.freeze(s.cells);
    Object.freeze(s.failed);
    Object.freeze(s.stats);
    Object.freeze(s.last);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const io = (r: number, w: number) => ({ reads: s.stats.reads + r, writes: s.stats.writes + w });
  const at = (disk: number, stripe: number) => cells[disk]![stripe]!;
  const alive = (d: number) => !failed[d];
  const stripeVals = (stripe: number) =>
    cells.map((col, d) => (alive(d) ? col[stripe]!.value : null));
  const disksOfCol = (stripe: number, col: number) =>
    layout(level, n, stripe)
      .map((sl, d) => ({ sl, d }))
      .filter(({ sl }) => sl.kind === 'data' && sl.col === col)
      .map(({ d }) => d);
  const parityDisks = (stripe: number) =>
    layout(level, n, stripe)
      .map((sl, d) => ({ sl, d }))
      .filter(({ sl }) => sl.kind !== 'data');
  const checkLost = () => {
    for (let st = 0; st < STRIPES; st++)
      if (solveStripe(level, n, st, stripeVals(st)) === null) return true;
    return false;
  };
  /**
   * Whether one block can no longer be written safely (Fix16 M-U17-01). RAID 0 and the mirrors
   * look at the block's own disk(s), as reads do: a failed RAID 10 pair does not stop writes to
   * the others. Parity levels need the whole stripe to stay consistent, so a stripe that cannot be
   * solved refuses even a write to a healthy disk.
   */
  const blockLost = (stripe: number, homes: number[]) =>
    level === 'raid0' || level === 'raid1' || level === 'raid10'
      ? !homes.some(alive)
      : solveStripe(level, n, stripe, stripeVals(stripe)) === null;

  push({}, 'step.start', { level, n, stripes: STRIPES, blocks: totalBlocks(level, n) }, []);

  /**
   * Disks whose blocks must be read to reconstruct the unknown block(s) of a stripe.
   * Mirrors need only the partner; RAID 5 all other blocks; RAID 6 with one unknown block needs the
   * data and P (or only the data when Q itself is unknown); several unknown blocks need everything alive.
   */
  const readersFor = (stripe: number, unknown: number[], aliveReaders: number[]): number[] => {
    if (level === 'raid1') return aliveReaders;
    if (level === 'raid10')
      return aliveReaders.filter((d) => Math.floor(d / 2) === Math.floor(unknown[0]! / 2));
    if (level === 'raid6' && unknown.length === 1) {
      const kind = layout(level, n, stripe)[unknown[0]!]!.kind;
      return aliveReaders.filter((d) => {
        const k = layout(level, n, stripe)[d]!.kind;
        return kind === 'Q' ? k === 'data' : k !== 'Q';
      });
    }
    return aliveReaders;
  };

  input.ops.forEach((op, index) => {
    const common = {
      index,
      op,
      reading: [] as [number, number][],
      writing: [] as [number, number][],
      result: null,
      last: { reads: 0, writes: 0 },
      rebuilding: null,
    };
    if (op.kind === 'fail') {
      if (failed[op.disk]) {
        push({ ...common, stage: 'ignored' }, 'step.alreadyFailed', { d: op.disk }, []);
        return;
      }
      failed[op.disk] = true;
      for (let st = 0; st < STRIPES; st++) at(op.disk, st).value = null;
      lost = checkLost();
      push(
        { ...common, stage: lost ? 'lost' : 'fail' },
        lost ? 'step.failLost' : 'step.fail',
        { d: op.disk },
        ['fail'],
      );
      return;
    }
    if (op.kind === 'replace') {
      if (!failed[op.disk]) {
        push({ ...common, stage: 'ignored' }, 'step.notFailed', { d: op.disk }, []);
        return;
      }
      failed[op.disk] = false; // the new disk is present but blank
      push({ ...common, stage: 'rebuild', rebuilding: op.disk }, 'step.replace', { d: op.disk }, [
        'rebuild',
      ]);
      // did this rebuild leave a stripe unrebuilt? (the array may be lost for another reason)
      let stripeLost = false;
      for (let st = 0; st < STRIPES; st++) {
        const vals = cells.map((col, d) =>
          d === op.disk ? null : alive(d) ? col[st]!.value : null,
        );
        // RAID 10 mirror pairs are independent: this disk only needs its own partner, even if
        // another pair has lost both copies.
        const mate = op.disk % 2 === 0 ? op.disk + 1 : op.disk - 1;
        const solved =
          level === 'raid10'
            ? vals[mate] === null || vals[mate] === undefined
              ? null
              : vals.map((v, d) => (d === op.disk ? vals[mate]! : v))
            : solveStripe(level, n, st, vals);
        const readers = cells
          .map((_, d) => d)
          .filter((d) => d !== op.disk && alive(d) && vals[d] !== null);
        // every block still missing in this stripe (the new disk first, plus any other failed disk)
        const unknown = [
          op.disk,
          ...cells.map((_, d) => d).filter((d) => d !== op.disk && vals[d] === null),
        ];
        // mirrors only need their partner; parity levels read every surviving block
        // (RAID 10: when the partner is gone too, no other pair can help, so nothing is read)
        const needed = readersFor(st, unknown, readers);
        if (solved === null) {
          lost = true;
          stripeLost = true;
          // nothing is read: the controller knows from its metadata that too few blocks survive,
          // as for a lost read (Fix16 L-U17-02)
          push(
            {
              stage: 'lost',
              reading: [],
              writing: [],
            },
            'step.rebuildLost',
            { d: op.disk, st },
            ['rebuild'],
          );
          continue;
        }
        at(op.disk, st).value = solved[op.disk]!;
        push(
          {
            stage: 'rebuild',
            reading: needed.map((d) => [d, st] as [number, number]),
            writing: [[op.disk, st]],
            stats: io(needed.length, 1),
            last: { reads: needed.length, writes: 1 },
            result: solved[op.disk]!,
          },
          level === 'raid1' || level === 'raid10' ? 'step.rebuildCopy' : 'step.rebuildXor',
          { d: op.disk, st, v: solved[op.disk]!, r: needed.length },
          [
            'rebuild',
            level === 'raid1' || level === 'raid10' ? 'rebuild-copy' : 'rebuild-xor',
            'rebuild-write',
          ],
        );
      }
      lost = checkLost();
      // rebuilding is over (a lost stripe already said so stripe by stripe). A RAID 10 pair can be
      // rebuilt while another pair stays lost: say so (Fix16 L-U17-V-01).
      if (!stripeLost && lost) {
        push(
          { stage: 'rebuild', reading: [], writing: [], rebuilding: null },
          'step.rebuildDoneLost',
          { d: op.disk },
          [],
        );
      } else if (!stripeLost) {
        // other disks can still be down (RAID 6 after two failures, RAID 10 with two pairs hit)
        const stillFailed = failed.map((f, d) => (f ? d : -1)).filter((d) => d >= 0);
        push(
          { stage: 'rebuild', reading: [], writing: [], rebuilding: null },
          stillFailed.length > 1
            ? 'step.rebuildDoneDegradedMany'
            : stillFailed.length
              ? 'step.rebuildDoneDegraded'
              : 'step.rebuildDone',
          { d: op.disk, f: stillFailed },
          [], // a summary: the loop has finished
        );
      } else s = { ...s, rebuilding: null };
      return;
    }
    // read / write need a logical block
    const lbn = op.lbn;
    const st = Math.floor(lbn / dc);
    const col = lbn % dc;
    const homes = disksOfCol(st, col);
    if (op.kind === 'read') {
      // a replaced disk that could not be rebuilt is alive but blank: read its mirror instead
      const live = homes.find((d) => alive(d) && at(d, st).value !== null);
      // Mirrored levels read through mirror_read(); the striped and parity levels through read_block().
      const mirrored = level === 'raid1' || level === 'raid10';
      push({ ...common, stage: 'request' }, 'step.readReq', { lbn, d: homes[0]!, st }, [
        mirrored ? 'mirror-read' : 'read-req',
      ]);
      if (live !== undefined) {
        const v = at(live, st).value!;
        push(
          {
            stage: 'read',
            reading: [[live, st]],
            stats: io(1, 0),
            last: { reads: 1, writes: 0 },
            result: v,
          },
          // a mirror serving the copy of a failed disk is the degraded mirror read
          live === homes[0] ? 'step.readOk' : 'step.readMirror',
          { lbn, d: live, v, r: 1 },
          [mirrored ? 'mirror-read' : 'read-ok'],
        );
        return;
      }
      const solved = solveStripe(level, n, st, stripeVals(st));
      if (solved === null) {
        push({ stage: 'lost' }, 'step.readLost', { lbn }, ['read-lost']);
        return;
      }
      const v = solved[homes[0]!]!;
      const unknown = cells
        .map((_, d) => d)
        .filter((d) => !alive(d) || cells[d]![st]!.value === null);
      const aliveReaders = cells
        .map((_, d) => d)
        .filter((d) => alive(d) && cells[d]![st]!.value !== null);
      const readers = readersFor(
        st,
        level === 'raid1' || level === 'raid10' ? [homes[0]!] : unknown,
        aliveReaders,
      );
      push(
        {
          stage: 'read',
          reading: readers.map((d) => [d, st] as [number, number]),
          stats: io(readers.length, 0),
          last: { reads: readers.length, writes: 0 },
          result: v,
        },
        level === 'raid1' || level === 'raid10' ? 'step.readMirror' : 'step.readDegraded',
        { lbn, d: homes[0]!, v, r: readers.length },
        [level === 'raid1' || level === 'raid10' ? 'mirror-read' : 'read-degraded'],
      );
      return;
    }
    // write
    const nv = op.value;
    push({ ...common, stage: 'request' }, 'step.writeReq', { lbn, v: nv, d: homes[0]!, st }, [
      level === 'raid0'
        ? 'raid0-write'
        : level === 'raid1' || level === 'raid10'
          ? 'mirror-write'
          : 'write-req',
    ]);
    if (blockLost(st, homes)) {
      push({ stage: 'lost' }, 'step.writeLost', { lbn }, ['write-lost']);
      return;
    }
    if (level === 'raid0') {
      at(homes[0]!, st).value = nv;
      push(
        {
          stage: 'write',
          writing: [[homes[0]!, st]],
          stats: io(0, 1),
          last: { reads: 0, writes: 1 },
        },
        'step.write0',
        { lbn, d: homes[0]!, v: nv },
        ['raid0-write'],
      );
      return;
    }
    if (level === 'raid1' || level === 'raid10') {
      const targets = homes.filter(alive);
      for (const d of targets) at(d, st).value = nv;
      push(
        {
          stage: 'write',
          writing: targets.map((d) => [d, st] as [number, number]),
          stats: io(0, targets.length),
          last: { reads: 0, writes: targets.length },
        },
        'step.writeMirror',
        { lbn, v: nv, w: targets.length },
        ['mirror-write'],
      );
      return;
    }
    // ---- parity levels
    const home = homes[0]!;
    const par = parityDisks(st);
    const aliveParity = par.filter(({ d }) => alive(d));
    const newParity = (data: number[]) => parityOf(level, data);
    const dataNow = () =>
      Array.from(
        { length: dc },
        (_, c) => solveStripe(level, n, st, stripeVals(st))![disksOfCol(st, c)[0]!]!,
      );

    if (alive(home)) {
      // The target block is on a healthy disk: read-modify-write with whatever parity is still alive.
      const old = at(home, st).value!;
      if (aliveParity.length === 0) {
        at(home, st).value = nv;
        push(
          { stage: 'write', writing: [[home, st]], stats: io(0, 1), last: { reads: 0, writes: 1 } },
          'step.dataOnly',
          { lbn },
          ['data-only'],
        );
        return;
      }
      const readsAt: [number, number][] = [
        [home, st],
        ...aliveParity.map(({ d }) => [d, st] as [number, number]),
      ];
      push(
        {
          stage: 'read',
          reading: readsAt,
          stats: io(readsAt.length, 0),
          last: { reads: readsAt.length, writes: 0 },
        },
        'step.rmwRead',
        { lbn, old, r: readsAt.length },
        ['rmw-read'],
      );
      const delta = old ^ nv;
      const oldP = aliveParity.find(({ sl }) => sl.kind === 'P');
      const oldQ = aliveParity.find(({ sl }) => sl.kind === 'Q');
      const p = oldP ? at(oldP.d, st).value! ^ delta : null;
      const q = oldQ ? at(oldQ.d, st).value! ^ gfMul(gPow(col), delta) : null;
      if (oldP && oldQ) {
        push(
          { stage: 'compute', reading: [], result: p },
          'step.rmwCompute6',
          { old, v: nv, oldP: at(oldP.d, st).value!, p: p! },
          ['rmw-compute', 'rmw-compute-q'],
        );
      } else if (oldP) {
        push(
          { stage: 'compute', reading: [], result: p },
          'step.rmwCompute',
          { old, v: nv, oldP: at(oldP.d, st).value!, p: p! },
          ['rmw-compute'],
        );
      } else {
        push(
          { stage: 'compute', reading: [], result: q },
          'step.rmwCompute6Q',
          { old, v: nv, oldQ: at(oldQ!.d, st).value!, q: q! },
          ['rmw-compute-q'],
        );
      }
      at(home, st).value = nv;
      const writesAt: [number, number][] = [[home, st]];
      for (const { sl, d } of aliveParity) {
        const cell = at(d, st);
        cell.value = sl.kind === 'P' ? cell.value! ^ delta : cell.value! ^ gfMul(gPow(col), delta);
        writesAt.push([d, st]);
      }
      push(
        {
          stage: 'write',
          reading: [], // the reads are done: only the written cells are framed
          writing: writesAt,
          stats: io(0, writesAt.length),
          last: { reads: 0, writes: writesAt.length },
        },
        'step.rmwWrite',
        { lbn, w: writesAt.length, total: readsAt.length + writesAt.length },
        ['rmw-write'],
      );
      return;
    }
    // The target disk has failed: reconstruct-write. Read the surviving other data blocks (and the
    // surviving parity when another data block is missing too), recompute the parity blocks that are alive.
    const data = dataNow();
    data[col] = nv;
    const others = Array.from({ length: dc }, (_, c) => c).filter((c) => c !== col);
    const missingOthers = others.filter((c) => !alive(disksOfCol(st, c)[0]!));
    const readsAt: [number, number][] = [];
    for (const c of others) {
      const d = disksOfCol(st, c)[0]!;
      if (alive(d)) readsAt.push([d, st]);
    }
    if (missingOthers.length > 0) for (const { d } of aliveParity) readsAt.push([d, st]);
    push(
      {
        stage: 'read',
        reading: readsAt,
        stats: io(readsAt.length, 0),
        last: { reads: readsAt.length, writes: 0 },
      },
      'step.degRead',
      { lbn, r: readsAt.length },
      ['deg-read'],
    );
    const { p, q } = newParity(data);
    // narrate (and highlight) only the parity blocks that are still alive and get written
    const pAlive = aliveParity.some(({ sl }) => sl.kind === 'P');
    const qAlive = aliveParity.some(({ sl }) => sl.kind === 'Q');
    push(
      { stage: 'compute', reading: [], result: pAlive ? p : q },
      pAlive && qAlive ? 'step.degCompute6' : pAlive ? 'step.degCompute' : 'step.degCompute6Q',
      { v: nv, p, q },
      qAlive ? ['deg-read', 'deg-compute-q'] : ['deg-read'],
    );
    const writesAt: [number, number][] = [];
    for (const { sl, d } of aliveParity) {
      at(d, st).value = sl.kind === 'P' ? p : q;
      writesAt.push([d, st]);
    }
    push(
      {
        stage: 'write',
        reading: [], // the reads are done: only the written cells are framed
        writing: writesAt,
        stats: io(0, writesAt.length),
        last: { reads: 0, writes: writesAt.length },
      },
      'step.degWrite',
      { lbn, w: writesAt.length },
      ['deg-write'],
    );
  });
  push({ stage: 'idle', op: null, reading: [], writing: [], result: null }, 'step.done', {}, []);
  return steps;
}

/** I/Os of one small write on a healthy array, for the comparison table. */
export function smallWriteIos(level: Level): { reads: number; writes: number } {
  switch (level) {
    case 'raid0':
      return { reads: 0, writes: 1 };
    case 'raid1':
    case 'raid10':
      return { reads: 0, writes: 2 };
    case 'raid5':
      return { reads: 2, writes: 2 };
    case 'raid6':
      return { reads: 3, writes: 3 };
  }
}

/** Disks that may fail without data loss (worst case). */
export function faultTolerance(level: Level): number {
  return level === 'raid0' ? 0 : level === 'raid6' ? 2 : 1;
}

/** Usable fraction of the raw capacity. */
export function capacity(level: Level, n: number): number {
  return level === 'raid1' || level === 'raid10' ? 0.5 : dataCols(level, n) / n;
}
