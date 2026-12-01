import type { Step, Trace } from '@/engine/trace';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

export type Method = 'bitvector' | 'linked' | 'grouping' | 'counting';
export const METHODS: Method[] = ['bitvector', 'linked', 'grouping', 'counting'];

export const DISK_BLOCKS = 64;
export const LIMITS = { maxRequest: 24, byteBits: 8, group: 4 } as const;

export interface Input {
  method: Method;
  /** used[i] === true when block i is allocated. Length DISK_BLOCKS. */
  used: boolean[];
  /** Blocks to allocate. */
  n: number;
}

export interface State {
  method: Method;
  used: boolean[];
  /** Blocks allocated by this request so far. */
  taken: number[];
  /** Cost counter: bytes scanned / list blocks read / index blocks read / run entries examined. */
  cost: number;
  /** Item currently examined: byte index, free-list position, group index or run index. */
  focus: number | null;
  done: boolean;
  failed: boolean;
}

export function normalize(i: Input): Input {
  const used = Array.from({ length: DISK_BLOCKS }, (_, k) => Boolean(i.used[k]));
  const n = Math.min(LIMITS.maxRequest, Math.max(1, Number.isFinite(i.n) ? Math.round(i.n) : 1));
  return { method: i.method, used, n };
}

export const freeList = (used: boolean[]) => used.flatMap((u, i) => (u ? [] : [i]));

/** Maximal runs of free blocks as (start, length). */
export function runs(used: boolean[]): { start: number; len: number }[] {
  const out: { start: number; len: number }[] = [];
  used.forEach((u, i) => {
    if (u) return;
    const last = out[out.length - 1];
    if (last && last.start + last.len === i) last.len++;
    else out.push({ start: i, len: 1 });
  });
  return out;
}

/** Groups of the grouping scheme: the first block of each group of G holds the addresses of the next G−1 and of the next group. */
export function groups(used: boolean[]): number[][] {
  const free = freeList(used);
  const out: number[][] = [];
  for (let i = 0; i < free.length; i += LIMITS.group) out.push(free.slice(i, i + LIMITS.group));
  return out;
}

export function simulate(raw: Input): Trace<State, StringKey> {
  const { method, used, n } = normalize(raw);
  const free = freeList(used);
  const steps: Step<State, StringKey>[] = [];
  let s: State = { method, used, taken: [], cost: 0, focus: null, done: false, failed: false };
  const push = (key: StringKey, marks: string[], patch: Partial<State>, params: Params = {}) => {
    s = { ...s, ...patch };
    steps.push({
      state: s,
      narration: { key, params: { n, free: free.length, ...params } },
      marks,
    });
  };
  const take = (blocks: number[]) => [...s.taken, ...blocks];
  push(`${method}.init` as StringKey, ['init'], {}, { runs: runs(used).length, g: LIMITS.group });

  if (method === 'bitvector') {
    const bytes = DISK_BLOCKS / LIMITS.byteBits;
    for (let b = 0; b < bytes && s.taken.length < n; b++) {
      const got: number[] = [];
      for (let k = 0; k < LIMITS.byteBits && s.taken.length + got.length < n; k++) {
        const blk = b * LIMITS.byteBits + k;
        if (!used[blk]) got.push(blk);
      }
      push(
        got.length ? 'bitvector.take' : 'bitvector.scan',
        got.length ? ['scan', 'set'] : ['scan', 'skip'],
        { cost: s.cost + 1, focus: b, taken: take(got) },
        { byte: b, n: got.length, blocks: got },
      );
    }
  } else if (method === 'linked') {
    for (let i = 0; i < Math.min(n, free.length); i++) {
      push(
        free[i + 1] === undefined ? 'linked.takeLast' : 'linked.take',
        ['pop'],
        { cost: s.cost + 1, focus: i, taken: take([free[i]!]) },
        { block: free[i]!, next: free[i + 1] ?? -1 },
      );
    }
  } else if (method === 'grouping') {
    const gs = groups(used);
    for (let g = 0; g < gs.length && s.taken.length < n; g++) {
      const blocks = gs[g]!.slice(0, n - s.taken.length);
      push(
        'grouping.take',
        ['group'],
        { cost: s.cost + 1, focus: g, taken: take(blocks) },
        { index: gs[g]![0]!, blocks, n: blocks.length },
      );
    }
  } else {
    const rs = runs(used);
    for (let r = 0; r < rs.length && s.taken.length < n; r++) {
      const want = n - s.taken.length;
      const len = Math.min(want, rs[r]!.len);
      const blocks = Array.from({ length: len }, (_, k) => rs[r]!.start + k);
      push(
        'counting.take',
        ['run'],
        { cost: s.cost + 1, focus: r, taken: take(blocks) },
        { start: rs[r]!.start, n: rs[r]!.len, used: len },
      );
    }
  }

  const failed = s.taken.length < n;
  push(
    failed ? 'step.fail' : 'step.done',
    // the free list returns -1 as soon as it runs dry; the other listings end in one return line
    [failed && method === 'linked' ? 'fail' : 'done'],
    { done: true, failed, focus: null },
    // step.done counts what was allocated as `n` (it picks the `.one` wording); step.fail keeps
    // `n` = the request and names the allocated part `got`
    failed ? { got: s.taken.length, cost: s.cost } : { n: s.taken.length, cost: s.cost },
  );
  return steps;
}

/** Closed-form cost for the comparison panel. */
export function cost(i: Input): Record<Method, number> {
  const t = (m: Method) => simulate({ ...i, method: m }).at(-1)!.state.cost;
  return {
    bitvector: t('bitvector'),
    linked: t('linked'),
    grouping: t('grouping'),
    counting: t('counting'),
  };
}

/** Bytes needed by a bitmap with one bit per block (BigInt: a 16 TiB disk is fine, a 16 EiB one is not for doubles). */
export function bitmapBytes(diskBytes: bigint, blockSize: bigint): bigint {
  const blocks = (diskBytes + blockSize - 1n) / blockSize;
  return (blocks + 7n) / 8n;
}
