import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Mode = 'cow' | 'lfs';
export const MODES: Mode[] = ['cow', 'lfs'];

/** `target` is a leaf name ('a1'…'b2') in COW mode, and 'f<file>.<block>' ('f1.0'…'f4.1') in LFS mode. */
export type Action =
  | { kind: 'write'; target: string }
  | { kind: 'snapshot' }
  | { kind: 'drop'; snap: number }
  | { kind: 'clean' };

export const LEAVES = ['a1', 'a2', 'b1', 'b2'] as const;
export const FILE_BLOCKS = [
  'f1.0',
  'f1.1',
  'f2.0',
  'f2.1',
  'f3.0',
  'f3.1',
  'f4.0',
  'f4.1',
] as const;
export const LIMITS = { maxActions: 40, maxSnapshots: 4, segments: 6, perSegment: 4 } as const;

// ------------------------------------------------------------------ COW
export interface CowBlock {
  id: number;
  label: string;
  children: number[];
}
export interface CowState {
  mode: 'cow';
  blocks: Record<number, CowBlock>;
  live: number;
  snapshots: { n: number; root: number }[];
  nextId: number;
  nextSnap: number;
  /** Every block ever written (the initial 7 count). */
  written: number;
  touched: number[];
}
// ------------------------------------------------------------------ LFS
export interface Slot {
  file: number;
  blk: number;
  /** Version counter, to show that rewritten blocks move to the head of the log. */
  ver: number;
}
export interface LfsState {
  mode: 'lfs';
  segments: (Slot | null)[][];
  /** imap[file][blk] = [segment, slot] of the live copy. */
  imap: Record<string, [number, number]>;
  userWrites: number;
  totalWrites: number;
  cleaned: number;
  touched: [number, number][];
}
export type State = CowState | LfsState;

export function initialCow(): CowState {
  const blocks: Record<number, CowBlock> = {
    1: { id: 1, label: 'root', children: [2, 3] },
    2: { id: 2, label: 'A', children: [4, 5] },
    3: { id: 3, label: 'B', children: [6, 7] },
    4: { id: 4, label: 'a1', children: [] },
    5: { id: 5, label: 'a2', children: [] },
    6: { id: 6, label: 'b1', children: [] },
    7: { id: 7, label: 'b2', children: [] },
  };
  return {
    mode: 'cow',
    blocks,
    live: 1,
    snapshots: [],
    nextId: 8,
    nextSnap: 1,
    written: 7,
    touched: [],
  };
}

export function initialLfs(): LfsState {
  const segments: (Slot | null)[][] = Array.from({ length: LIMITS.segments }, () =>
    Array<Slot | null>(LIMITS.perSegment).fill(null),
  );
  const imap: Record<string, [number, number]> = {};
  FILE_BLOCKS.forEach((name, i) => {
    const seg = Math.floor(i / LIMITS.perSegment);
    const slot = i % LIMITS.perSegment;
    const [f, b] = parseTarget(name)!;
    segments[seg]![slot] = { file: f, blk: b, ver: 1 };
    imap[name] = [seg, slot];
  });
  return {
    mode: 'lfs',
    segments,
    imap,
    userWrites: FILE_BLOCKS.length,
    totalWrites: FILE_BLOCKS.length,
    cleaned: 0,
    touched: [],
  };
}

export function parseTarget(t: string): [number, number] | null {
  const m = /^f([1-4])\.([01])$/.exec(t);
  return m ? [Number(m[1]), Number(m[2])] : null;
}
const nameOf = (s: Slot) => `f${s.file}.${s.blk}`;

/** Blocks reachable from the live root and every snapshot root. */
export function reachableIds(s: CowState): Set<number> {
  const seen = new Set<number>();
  const stack = [s.live, ...s.snapshots.map((x) => x.root)];
  while (stack.length) {
    const id = stack.pop()!;
    if (seen.has(id) || !s.blocks[id]) continue;
    seen.add(id);
    stack.push(...s.blocks[id]!.children);
  }
  return seen;
}

export function cowInUse(s: CowState): number {
  return Object.keys(s.blocks).length;
}

type P = Record<string, string | number>;
interface R<S> {
  state: S;
  key: StringKey;
  params?: P;
  marks: string[];
}

function sweep(s: CowState): { state: CowState; freed: number } {
  const live = reachableIds(s);
  const blocks = Object.fromEntries(
    Object.entries(s.blocks).filter(([id]) => live.has(Number(id))),
  );
  return {
    state: { ...s, blocks },
    freed: Object.keys(s.blocks).length - Object.keys(blocks).length,
  };
}

function applyCow(s: CowState, a: Action): R<CowState> {
  const keep = (key: StringKey, params?: P): R<CowState> => ({
    state: { ...s, touched: [] },
    key,
    params,
    marks: [],
  });
  if (a.kind === 'clean') return keep('cow.noClean');
  if (a.kind === 'snapshot') {
    if (s.snapshots.length >= LIMITS.maxSnapshots)
      return keep('cow.maxSnap', { n: LIMITS.maxSnapshots });
    const n = s.nextSnap;
    return {
      state: {
        ...s,
        snapshots: [...s.snapshots, { n, root: s.live }],
        nextSnap: n + 1,
        touched: [s.live],
      },
      key: 'cow.snapshot',
      params: { n, root: s.live },
      marks: ['snapshot'],
    };
  }
  if (a.kind === 'drop') {
    const snap = s.snapshots.find((x) => x.n === a.snap);
    if (!snap) return keep('cow.noSnap', { n: a.snap });
    const r = sweep({ ...s, snapshots: s.snapshots.filter((x) => x !== snap), touched: [] });
    return {
      state: r.state,
      key: 'cow.drop',
      params: { n: snap.n, freed: r.freed },
      marks: ['free'],
    };
  }
  // write: copy the leaf and every ancestor up to a new root
  const path: number[] = [];
  const find = (id: number): boolean => {
    const b = s.blocks[id];
    if (!b) return false;
    path.push(id);
    if (b.label === a.target && b.children.length === 0) return true;
    for (const c of b.children) if (find(c)) return true;
    path.pop();
    return false;
  };
  if (!find(s.live)) return keep('cow.badTarget', { target: a.target });
  const blocks = { ...s.blocks };
  let nextId = s.nextId;
  let childNew = -1;
  const created: number[] = [];
  for (let i = path.length - 1; i >= 0; i--) {
    const old = s.blocks[path[i]!]!;
    const id = nextId++;
    const children =
      i === path.length - 1
        ? old.children
        : old.children.map((c) => (c === path[i + 1] ? childNew : c));
    blocks[id] = { id, label: old.label, children };
    childNew = id;
    created.push(id);
  }
  const r = sweep({
    ...s,
    blocks,
    live: childNew,
    nextId,
    written: s.written + created.length,
    touched: created,
  });
  return {
    state: r.state,
    key: 'cow.write',
    params: { target: a.target, n: created.length, root: childNew, freed: r.freed },
    // copy the path, switch the root pointer, and reclaim what no root reaches any more
    marks: r.freed > 0 ? ['copy', 'commit', 'free'] : ['copy', 'commit'],
  };
}

// ------------------------------------------------------------------ LFS ops
export function freeSlots(s: LfsState): [number, number][] {
  const out: [number, number][] = [];
  s.segments.forEach((seg, i) => seg.forEach((x, j) => x === null && out.push([i, j])));
  return out;
}
export function isLive(s: LfsState, seg: number, slot: number): boolean {
  const x = s.segments[seg]![slot];
  if (!x) return false;
  const at = s.imap[nameOf(x)];
  return Boolean(at && at[0] === seg && at[1] === slot);
}
export const liveCount = (s: LfsState, seg: number) =>
  s.segments[seg]!.filter((_, j) => isLive(s, seg, j)).length;

function append(
  s: LfsState,
  name: string,
  ver: number,
  user: boolean,
): { state: LfsState; at: [number, number] } | null {
  const spot = freeSlots(s)[0];
  if (!spot) return null;
  const [f, b] = parseTarget(name)!;
  const segments = s.segments.map((x) => [...x]);
  segments[spot[0]]![spot[1]] = { file: f, blk: b, ver };
  return {
    state: {
      ...s,
      segments,
      imap: { ...s.imap, [name]: spot },
      userWrites: s.userWrites + (user ? 1 : 0),
      totalWrites: s.totalWrites + 1,
    },
    at: spot,
  };
}

function applyLfs(s: LfsState, a: Action): R<LfsState> {
  const keep = (key: StringKey, params?: P): R<LfsState> => ({
    state: { ...s, touched: [] },
    key,
    params,
    marks: [],
  });
  if (a.kind === 'snapshot' || a.kind === 'drop') return keep('lfs.noSnap');
  if (a.kind === 'write') {
    if (!parseTarget(a.target)) return keep('lfs.badTarget', { target: a.target });
    const old = s.imap[a.target]!;
    const ver = (s.segments[old[0]]![old[1]]?.ver ?? 0) + 1;
    const r = append(s, a.target, ver, true);
    if (!r) return keep('lfs.full', { target: a.target });
    return {
      state: { ...r.state, touched: [r.at, old] },
      key: 'lfs.write',
      params: { target: a.target, seg: r.at[0], slot: r.at[1], oldSeg: old[0], oldSlot: old[1] },
      marks: ['append'],
    };
  }
  // clean: only a segment holding dead blocks is worth cleaning; take the one with the fewest live
  // blocks (lowest index on ties). Like a real cleaner it reads the live blocks into memory, frees
  // the segment and appends them again, so it never needs free space elsewhere.
  const candidates = s.segments
    .map((seg, i) => ({
      i,
      live: liveCount(s, i),
      dead: seg.filter((x, j) => x !== null && !isLive(s, i, j)).length,
    }))
    .filter((c) => c.dead > 0);
  if (candidates.length === 0) return keep('lfs.nothingToClean');
  candidates.sort((x, y) => x.live - y.live || x.i - y.i);
  const victim = candidates[0]!;
  const liveBlocks = s.segments[victim.i]!.filter((_, j) => isLive(s, victim.i, j)) as Slot[];
  let st: LfsState = {
    ...s,
    segments: s.segments.map((row, i) =>
      i === victim.i ? Array<Slot | null>(LIMITS.perSegment).fill(null) : [...row],
    ),
  };
  for (const x of liveBlocks) {
    const spot = freeSlots(st)[0]!; // the freed segment guarantees room
    const segments = st.segments.map((row) => [...row]);
    segments[spot[0]]![spot[1]] = { ...x };
    st = {
      ...st,
      segments,
      imap: { ...st.imap, [nameOf(x)]: spot },
      totalWrites: st.totalWrites + 1,
    };
  }
  const moved = liveBlocks.length;
  return {
    state: { ...st, cleaned: st.cleaned + 1, touched: [] },
    key: moved ? 'lfs.clean' : 'lfs.cleanFree',
    params: { seg: victim.i, moved, dead: victim.dead },
    marks: ['clean'],
  };
}

export function simulate(actions: readonly Action[], mode: Mode): Trace<State, StringKey> {
  const init: State = mode === 'cow' ? initialCow() : initialLfs();
  return buildActionTrace<State, Action, StringKey>(
    // nothing has run yet: no line is lit (cow_commit() runs only when a write switches the root)
    { state: init, narration: { key: `${mode}.init` as StringKey }, marks: [] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = state.mode === 'cow' ? applyCow(state, action) : applyLfs(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}

export const writeAmplification = (s: LfsState) =>
  s.userWrites === 0 ? 1 : s.totalWrites / s.userWrites;
