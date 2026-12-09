import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Method = 'linear' | 'hash' | 'btree';
export const METHODS: Method[] = ['linear', 'hash', 'btree'];

export interface Input {
  method: Method;
  /** Entries in the directory (names f1 … fn). */
  n: number;
  /** 1-based index of the name to find; 0 means a name that does not exist. */
  k: number;
}

export const LIMITS = { maxN: 256, perBlock: 16, fanout: 8 } as const;

export interface State {
  method: Method;
  n: number;
  /** Hash buckets / B-tree levels (0 when unused). */
  buckets: number;
  chains: number[];
  levels: number[];
  compares: number;
  reads: number;
  /** What is being looked at: entry index, bucket index or [level, node]. */
  focus: Focus | null;
  /** After a miss: how far the search got (drawn as already compared, nothing current). */
  scanned: Focus | null;
  /** B+ tree: the node read at each level so far (Fix16 L-U22-05); empty for the other methods. */
  path: number[];
  found: boolean | null;
  target: string;
}

export interface Focus {
  kind: 'entry' | 'bucket' | 'node';
  a: number;
  b?: number;
}

export function normalize(i: Input): Input {
  const c = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, Number.isFinite(v) ? Math.round(v) : lo));
  const n = c(i.n, 1, LIMITS.maxN);
  return { method: i.method, n, k: c(i.k, 0, n) };
}

/** djb2: a simple, deterministic string hash. */
export function hash(s: string): number {
  let h = 5381;
  for (const ch of s) h = (Math.imul(h, 33) + ch.charCodeAt(0)) >>> 0;
  return h;
}
export const bucketCount = (n: number) => Math.max(4, Math.ceil(n / 2));
const nameOf = (i: number) => `f${i}`;

export function chainsFor(n: number): number[] {
  const m = bucketCount(n);
  const chains = new Array<number>(m).fill(0);
  for (let i = 1; i <= n; i++) chains[hash(nameOf(i)) % m]!++;
  return chains;
}

/** Node counts per level of a B+ tree with the given fanout, root first. */
export function levelsFor(n: number): number[] {
  const out: number[] = [];
  let nodes = Math.ceil(n / LIMITS.fanout);
  out.unshift(nodes);
  while (nodes > 1) {
    nodes = Math.ceil(nodes / LIMITS.fanout);
    out.unshift(nodes);
  }
  return out;
}

const log2Ceil = (x: number) => Math.max(1, Math.ceil(Math.log2(Math.max(2, x))));

/** Closed-form cost, used by the comparison panel and checked against the trace. */
export function cost(i: Input): Record<Method, { compares: number; reads: number }> {
  const target = i.k === 0 ? 'zzz' : nameOf(i.k);
  const found = i.k !== 0;
  const linearCmp = found ? i.k : i.n;
  const m = bucketCount(i.n);
  const b = hash(target) % m;
  let before = 0;
  let chainLen = 0;
  for (let j = 1; j <= i.n; j++) {
    if (hash(nameOf(j)) % m === b) {
      chainLen++;
      if (found && j < i.k) before++;
    }
  }
  const hashCmp = found ? before + 1 : chainLen;
  const lv = levelsFor(i.n);
  return {
    linear: { compares: linearCmp, reads: Math.ceil(linearCmp / LIMITS.perBlock) },
    hash: { compares: hashCmp, reads: 1 },
    btree: { compares: lv.length * log2Ceil(LIMITS.fanout), reads: lv.length },
  };
}

export function simulate(raw: Input): Trace<State, StringKey> {
  const input = normalize(raw);
  const { n, k, method } = input;
  const target = k === 0 ? 'zzz' : nameOf(k);
  const steps: Step<State, StringKey>[] = [];
  let s: State = {
    method,
    n,
    buckets: method === 'hash' ? bucketCount(n) : 0,
    chains: method === 'hash' ? chainsFor(n) : [],
    levels: method === 'btree' ? levelsFor(n) : [],
    compares: 0,
    reads: 0,
    focus: null,
    scanned: null,
    path: [],
    found: null,
    target,
  };
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    steps.push({ state: s, narration: { key, params: { name: target, n, ...params } }, marks });
  };
  push(
    `${method}.init` as StringKey,
    ['init'],
    {},
    { m: s.buckets, h: s.levels.length, f: LIMITS.fanout, b: LIMITS.perBlock },
  );

  if (method === 'linear') {
    const last = k === 0 ? n : k;
    for (let i = 1; i <= last; i++) {
      push(
        'linear.cmp',
        ['scan'],
        { compares: i, reads: Math.ceil(i / LIMITS.perBlock), focus: { kind: 'entry', a: i } },
        { i, entry: nameOf(i) },
      );
    }
  } else if (method === 'hash') {
    const m = bucketCount(n);
    const bkt = hash(target) % m;
    push(
      'hash.compute',
      ['hash'],
      { focus: { kind: 'bucket', a: bkt }, reads: 1 },
      { h: hash(target), m, bucket: bkt },
    );
    let seen = 0;
    for (let j = 1; j <= n; j++) {
      if (hash(nameOf(j)) % m !== bkt) continue;
      seen++;
      push(
        'hash.cmp',
        ['chain'],
        { compares: seen, focus: { kind: 'bucket', a: bkt } },
        { entry: nameOf(j), pos: seen },
      );
      if (j === k) break;
    }
  } else {
    const lv = levelsFor(n);
    // Keys are sorted as strings (f1, f10, f100, …, f11, …); leaves hold `fanout` keys each and
    // every inner node `fanout` children. A missing name ("zzz") sorts after every entry.
    let rank = n;
    if (k !== 0) {
      rank = 0;
      for (let j = 1; j <= n; j++) if (nameOf(j) < nameOf(k)) rank++;
    }
    lv.forEach((nodes, i) => {
      const span = Math.pow(LIMITS.fanout, lv.length - i);
      const node = Math.min(nodes - 1, Math.floor(rank / span));
      push(
        i === lv.length - 1 ? 'btree.leaf' : 'btree.node',
        [i === lv.length - 1 ? 'leaf' : 'descend'],
        {
          compares: s.compares + log2Ceil(LIMITS.fanout),
          reads: i + 1,
          focus: { kind: 'node', a: i, b: node },
          path: [...s.path, node],
        },
        { level: i + 1, h: lv.length, c: log2Ceil(LIMITS.fanout) },
      );
    });
  }
  // a hash miss on an empty bucket needs no comparison at all (Fix16 S-U22-01)
  const emptyBucket = method === 'hash' && k === 0 && s.compares === 0;
  push(
    emptyBucket
      ? 'hash.missEmpty'
      : k === 0
        ? (`${method}.miss` as StringKey)
        : (`${method}.found` as StringKey),
    [k === 0 ? 'miss' : 'found'],
    // a miss ends on nothing: the last entry looked at is not the answer, but what was
    // compared stays shaded (an entry focus counts the last one as compared too)
    k === 0
      ? {
          found: false,
          focus: null,
          scanned: s.focus && s.focus.kind === 'entry' ? { ...s.focus, a: s.focus.a + 1 } : s.focus,
        }
      : { found: true },
    // `n` is the count the sentence leads with (picks the `.one` wording): node reads for a
    // B+ tree, comparisons otherwise
    {
      compares: s.compares,
      reads: s.reads,
      n: method === 'btree' ? s.reads : s.compares,
      ...(s.focus?.kind === 'bucket' ? { bucket: s.focus.a } : {}),
    },
  );
  return steps;
}
