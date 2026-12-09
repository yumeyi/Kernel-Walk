import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type Structure = 'single' | 'two' | 'tree' | 'acyclic' | 'general';
export const STRUCTURES: Structure[] = ['single', 'two', 'tree', 'acyclic', 'general'];

export type Op =
  | { op: 'mkdir'; path: string }
  | { op: 'create'; path: string }
  | { op: 'link'; path: string; target: string }
  | { op: 'cd'; path: string }
  | { op: 'lookup'; path: string }
  | { op: 'rm'; path: string }
  | { op: 'gc' };

export interface Entry {
  name: string;
  id: number;
}
export interface Node {
  kind: 'dir' | 'file';
  entries: Entry[];
}
export interface State {
  structure: Structure;
  nodes: Record<number, Node>;
  cwd: number;
  nextId: number;
  /**
   * Rows of the listing (`listing()` keys) the last operation walked through, in order. A path that
   * runs through a row shown again (a link or a cycle) stops there: that row is not expanded.
   */
  walked: string[];
  /** Nodes that no path from the root reaches but that still exist (leaked by cycles). */
  unreachable: number[];
}

export const ROOT = 0;
export const LIMITS = { maxOps: 40, maxNodes: 64, maxDepth: 16 } as const;

export function initialState(structure: Structure): State {
  return {
    structure,
    nodes: { [ROOT]: { kind: 'dir', entries: [] } },
    cwd: ROOT,
    nextId: 1,
    walked: [], // nothing has been walked yet
    unreachable: [],
  };
}

function split(path: string): { abs: boolean; parts: string[] } {
  return { abs: path.startsWith('/'), parts: path.split('/').filter((p) => p && p !== '.') };
}

/** Walk a path component by component; stops at the first missing name or non-directory. */
export function resolve(s: State, path: string): { walked: number[]; id: number | null } {
  const { abs, parts } = split(path);
  let cur = abs ? ROOT : s.cwd;
  const walked = [cur];
  for (const p of parts.slice(0, LIMITS.maxDepth)) {
    const n = s.nodes[cur];
    const e = n?.kind === 'dir' ? n.entries.find((x) => x.name === p) : undefined;
    if (!e) return { walked, id: null };
    cur = e.id;
    walked.push(cur);
  }
  return { walked, id: parts.length > LIMITS.maxDepth ? null : cur };
}

/** One row of the listing: a depth-first walk from the root, each node expanded only once. */
export interface Row {
  /** The path the listing reached this row by ('' for the root). */
  key: string;
  depth: number;
  name: string;
  id: number;
  /** The node was already listed above (a second link, or a cycle): not expanded again. */
  again: boolean;
  isDir: boolean;
}

export function listing(s: State): Row[] {
  const out: Row[] = [];
  const seen = new Set<number>();
  const walk = (id: number, name: string, depth: number, key: string) => {
    const node = s.nodes[id];
    if (!node) return;
    const again = seen.has(id);
    out.push({ key, depth, name, id, again, isDir: node.kind === 'dir' });
    if (again) return;
    seen.add(id);
    for (const e of node.entries) walk(e.id, e.name, depth + 1, `${key}/${e.name}`);
  };
  walk(ROOT, '', 0, '');
  return out;
}

/**
 * The listing rows a path walk passes through (Fix16 M-U21-01): the walk follows the names on
 * screen, so a second name of a node lights its own row, not the row where the node was first
 * listed. It stops at a row shown again (that row is not expanded) or at a missing name.
 */
export function walkRows(s: State, path: string): string[] {
  const rows = listing(s);
  const byKey = new Map(rows.map((r) => [r.key, r]));
  const { abs, parts } = split(path);
  let cur = abs ? byKey.get('') : rows.find((r) => r.id === s.cwd && !r.again);
  if (!cur) return [];
  const out = [cur.key];
  for (const p of parts.slice(0, LIMITS.maxDepth)) {
    if (cur.again) break;
    const next = byKey.get(`${cur.key}/${p}`);
    if (!next) break;
    out.push(next.key);
    cur = next;
  }
  return out;
}

/** The rows of a new or removed entry's directory and of the entry itself (if still listed). */
function entryRows(s: State, path: string): string[] {
  const keys = walkRows(s, path);
  return keys.length === split(path).parts.length + 1 ? keys.slice(-2) : keys.slice(-1);
}

function parentOf(s: State, path: string): { dir: number | null; name: string; depth: number } {
  const { abs, parts } = split(path);
  const name = parts.at(-1) ?? '';
  const r = resolve(s, (abs ? '/' : '') + parts.slice(0, -1).join('/'));
  return {
    dir: r.id !== null && s.nodes[r.id]?.kind === 'dir' ? r.id : null,
    name,
    depth: parts.length,
  };
}

export function reachable(s: State): Set<number> {
  const seen = new Set<number>([ROOT]);
  const stack = [ROOT];
  while (stack.length) {
    for (const e of s.nodes[stack.pop()!]?.entries ?? [])
      if (!seen.has(e.id) && s.nodes[e.id]) {
        seen.add(e.id);
        stack.push(e.id);
      }
  }
  return seen;
}

export function linkCount(s: State, id: number): number {
  let n = 0;
  for (const node of Object.values(s.nodes)) for (const e of node.entries) if (e.id === id) n++;
  return n;
}

const withUnreachable = (s: State): State => {
  const live = reachable(s);
  return {
    ...s,
    unreachable: Object.keys(s.nodes)
      .map(Number)
      .filter((i) => !live.has(i)),
  };
};

function addEntry(s: State, dir: number, name: string, id: number, node?: Node): State {
  const d = s.nodes[dir]!;
  return {
    ...s,
    nodes: {
      ...s.nodes,
      ...(node ? { [id]: node } : {}),
      [dir]: { ...d, entries: [...d.entries, { name, id }] },
    },
    nextId: node ? s.nextId + 1 : s.nextId,
  };
}

/** Free a node whose last link is gone; children lose one link each and may be freed too. */
function release(s: State, id: number): State {
  const node = s.nodes[id];
  if (!node || id === ROOT) return s;
  const rest = { ...s.nodes };
  delete rest[id];
  let next: State = { ...s, nodes: rest };
  for (const e of node.entries)
    if (next.nodes[e.id] && linkCount(next, e.id) === 0) next = release(next, e.id);
  return next;
}

type P = Record<string, string | number>;
interface R {
  state: State;
  key: StringKey;
  params?: P;
  marks: string[];
}

function apply(s: State, o: Op): R {
  const path = 'path' in o ? o.path : '';
  // A name that cannot be found fails in the path walk; every other refusal is a rule check.
  const LOOKUP_FAILS: readonly StringKey[] = [
    'step.notFound',
    'step.notDir',
    'step.noParent',
    'step.badPath',
  ];
  const rej = (key: StringKey, params: P = { path }): R => ({
    state: { ...s, walked: [] }, // refused: no walk is shown
    key,
    params,
    marks: [LOOKUP_FAILS.includes(key) ? 'fail' : 'reject'],
  });
  const st = s.structure;

  if (o.op === 'gc') {
    const live = reachable(s);
    const dead = Object.keys(s.nodes)
      .map(Number)
      .filter((i) => !live.has(i));
    const nodes = Object.fromEntries(Object.entries(s.nodes).filter(([i]) => live.has(Number(i))));
    return {
      state: { ...s, nodes, unreachable: [], walked: [] },
      key: dead.length ? 'step.gc' : 'step.gcNone',
      params: { n: dead.length },
      marks: ['gc'],
    };
  }

  if (o.op === 'lookup' || o.op === 'cd') {
    const r = resolve(s, path);
    if (r.id === null)
      return {
        ...rej('step.notFound', { path, n: r.walked.length - 1 }),
        marks: ['walk', 'fail'],
      };
    if (o.op === 'cd') {
      if (s.nodes[r.id]?.kind !== 'dir') return rej('step.notDir');
      // resolve() returned the directory before chdir can switch to it (Fix16 L-U21-V-01)
      return {
        state: { ...s, cwd: r.id, walked: walkRows(s, path) },
        key: 'step.cd',
        params: { path },
        marks: ['start', 'walk', 'found'],
      };
    }
    return {
      state: { ...s, walked: walkRows(s, path) },
      key: split(path).abs ? 'step.lookupAbs' : 'step.lookupRel',
      params: { path, n: r.walked.length - 1 },
      marks: ['start', 'walk', 'found'],
    };
  }

  if (o.op === 'mkdir' || o.op === 'create') {
    const kind = o.op === 'mkdir' ? 'dir' : 'file';
    if (Object.keys(s.nodes).length >= LIMITS.maxNodes) return rej('step.full');
    if (st === 'single' && kind === 'dir') return rej('step.noSubdirs');
    const { dir, name, depth } = parentOf(s, path);
    if (!name) return rej('step.badPath');
    if (dir === null) return rej('step.noParent');
    if (st === 'single' && depth > 1) return rej('step.singleFlat');
    if (st === 'two') {
      if (kind === 'dir' && depth !== 1) return rej('step.twoDepth');
      if (kind === 'file' && depth !== 2) return rej('step.twoFileDepth');
    }
    if (s.nodes[dir]!.entries.some((e) => e.name === name)) {
      return rej(st === 'single' ? 'step.nameClash' : 'step.exists');
    }
    const next = addEntry(s, dir, name, s.nextId, { kind, entries: [] });
    return {
      state: { ...next, walked: entryRows(next, path) },
      key: kind === 'dir' ? 'step.mkdir' : 'step.create',
      params: { path },
      marks: ['create'],
    };
  }

  if (o.op === 'link') {
    if (st !== 'acyclic' && st !== 'general') return rej('step.noLinks');
    const target = resolve(s, o.target);
    if (target.id === null)
      return rej('step.notFound', { path: o.target, n: target.walked.length - 1 });
    const { dir, name } = parentOf(s, path);
    if (dir === null || !name) return rej('step.noParent');
    if (s.nodes[dir]!.entries.some((e) => e.name === name)) return rej('step.exists');
    if (st === 'acyclic' && s.nodes[target.id]!.kind === 'dir') {
      // A link to a directory creates a cycle iff the directory already contains the link's own parent.
      const probe = addEntry(s, dir, name, target.id);
      if (reachableFrom(probe, target.id).has(dir))
        return rej('step.cycle', { path, target: o.target });
    }
    const next = addEntry(s, dir, name, target.id);
    return {
      state: withUnreachable({ ...next, walked: entryRows(next, path) }),
      key: 'step.link',
      params: { path, target: o.target, n: linkCount(next, target.id) },
      marks: ['create'],
    };
  }

  // rm
  const { dir, name } = parentOf(s, path);
  const e = dir === null ? undefined : s.nodes[dir]!.entries.find((x) => x.name === name);
  if (dir === null || !e) return rej('step.notFound', { path, n: 0 });
  const node = s.nodes[e.id]!;
  // a directory's last name cannot go while it has entries, in every structure (Fix10 D10)
  if (node.kind === 'dir' && node.entries.length > 0 && linkCount(s, e.id) === 1)
    return rej('step.notEmpty');
  const d = s.nodes[dir]!;
  let next: State = {
    ...s,
    nodes: { ...s.nodes, [dir]: { ...d, entries: d.entries.filter((x) => x !== e) } },
  };
  // the directory the name left (the name's own row is gone)
  next = { ...next, walked: walkRows(next, path).slice(-1) };
  const left = linkCount(next, e.id);
  if (left === 0) {
    next = release(next, e.id);
    return {
      state: withUnreachable(next),
      key: 'step.rmFreed',
      params: { path },
      marks: ['unlink', 'free'],
    };
  }
  next = withUnreachable(next);
  const leaked = next.unreachable.length;
  return {
    state: next,
    key: leaked ? 'step.rmLeak' : 'step.rmKept',
    params: { path, n: leaked || left },
    marks: ['unlink'],
  };
}

function reachableFrom(s: State, from: number): Set<number> {
  const seen = new Set<number>();
  const stack = [from];
  while (stack.length) {
    for (const e of s.nodes[stack.pop()!]?.entries ?? [])
      if (!seen.has(e.id) && s.nodes[e.id]) {
        seen.add(e.id);
        stack.push(e.id);
      }
  }
  return seen;
}

export function simulate(structure: Structure, ops: readonly Op[]): Trace<State, StringKey> {
  let s = initialState(structure);
  const steps: Trace<State, StringKey>[number][] = [
    { state: s, narration: { key: `init.${structure}` as StringKey }, marks: ['start'] },
  ];
  for (const o of ops.slice(0, LIMITS.maxOps)) {
    const r = apply(s, o);
    s = r.state;
    steps.push({ state: s, narration: { key: r.key, params: r.params }, marks: r.marks });
  }
  return steps;
}
