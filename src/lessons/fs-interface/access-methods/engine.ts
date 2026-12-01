import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Method = 'sequential' | 'direct' | 'indexed';
export const METHODS: Method[] = ['sequential', 'direct', 'indexed'];

export interface Input {
  method: Method;
  /** Number of fixed-size records in the file. */
  n: number;
  /** Records per block. */
  b: number;
  /** 1-based record wanted. */
  k: number;
}

export const LIMITS = { maxN: 512, maxB: 16, indexFanout: 8 } as const;

export interface State {
  dataBlocks: number;
  indexBlocks: number;
  targetBlock: number;
  /** Blocks read so far, in order. */
  readData: number[];
  readIndex: number[];
  current: { kind: 'data' | 'index'; block: number } | null;
  found: boolean;
  reads: number;
}

export function normalize(i: Input): Input {
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v) : lo));
  const n = clamp(i.n, 1, LIMITS.maxN);
  return { method: i.method, n, b: clamp(i.b, 1, LIMITS.maxB), k: clamp(i.k, 1, n) };
}

export function geometry(i: Input) {
  const dataBlocks = Math.ceil(i.n / i.b);
  const targetBlock = Math.floor((i.k - 1) / i.b);
  const indexBlocks = Math.ceil(dataBlocks / LIMITS.indexFanout);
  return { dataBlocks, targetBlock, indexBlocks };
}

/** Binary search over the sorted index blocks: the visited index blocks, ending at the hit. */
export function indexProbe(targetBlock: number, indexBlocks: number) {
  const want = Math.floor(targetBlock / LIMITS.indexFanout);
  const visited: { block: number; dir: 'hit' | 'left' | 'right' }[] = [];
  let lo = 0;
  let hi = indexBlocks - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const dir = mid === want ? 'hit' : mid > want ? 'left' : 'right';
    visited.push({ block: mid, dir });
    if (dir === 'hit') break;
    if (dir === 'left') hi = mid - 1;
    else lo = mid + 1;
  }
  return visited;
}

/** Number of block reads per method, for the comparison panel. */
export function cost(i: Input): Record<Method, number> {
  const g = geometry(i);
  return {
    sequential: g.targetBlock + 1,
    direct: 1,
    indexed: indexProbe(g.targetBlock, g.indexBlocks).length + 1,
  };
}

export function simulate(raw: Input): Trace<State, StringKey> {
  const input = normalize(raw);
  const g = geometry(input);
  const steps: Trace<State, StringKey>[number][] = [];
  let s: State = {
    ...g,
    readData: [],
    readIndex: [],
    current: null,
    found: false,
    reads: 0,
  };
  const push = (
    state: State,
    key: StringKey,
    marks: string[],
    params?: Record<string, number | string>,
  ) => {
    s = state;
    steps.push({ state, narration: { key, params }, marks });
  };
  const base = { k: input.k, n: input.n, b: input.b, blk: g.targetBlock };
  const readData = (blk: number, key: StringKey, mark: string) =>
    push(
      {
        ...s,
        readData: [...s.readData, blk],
        current: { kind: 'data', block: blk },
        reads: s.reads + 1,
      },
      key,
      [mark],
      { ...base, cur: blk, reads: s.reads + 1 },
    );
  const done = (key: StringKey, mark: string) =>
    // the summary reads nothing: the target block shows as “holds the record”, not “being read”
    push({ ...s, current: null, found: true }, key, [mark], { ...base, reads: s.reads });

  if (input.method === 'sequential') {
    push(s, 'seq.init', ['seq-init'], base);
    for (let blk = 0; blk <= g.targetBlock; blk++) readData(blk, 'seq.read', 'seq-read');
    done('seq.found', 'seq-found');
  } else if (input.method === 'direct') {
    push(s, 'dir.init', [], base);
    // computing the offset and seeking to it are the two highlighted lines
    push(s, 'dir.compute', ['dir-init', 'dir-seek'], { ...base, off: (input.k - 1) % input.b });
    readData(g.targetBlock, 'dir.read', 'dir-read');
    done('dir.found', 'dir-found');
  } else {
    push(s, 'idx.init', ['idx-init'], { ...base, ib: g.indexBlocks, e: LIMITS.indexFanout });
    for (const v of indexProbe(g.targetBlock, g.indexBlocks)) {
      push(
        {
          ...s,
          readIndex: [...s.readIndex, v.block],
          current: { kind: 'index', block: v.block },
          reads: s.reads + 1,
        },
        `idx.${v.dir}` as StringKey,
        ['idx-search'],
        { ...base, cur: v.block, reads: s.reads + 1 },
      );
    }
    readData(g.targetBlock, 'idx.data', 'idx-read');
    done('idx.found', 'idx-found');
  }
  return steps;
}
