import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const NAMES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export type Name = (typeof NAMES)[number];

/** `src` is always an existing directory entry. New names are chosen by the engine (lowest free letter). */
export type Action =
  | { kind: 'create' }
  | { kind: 'ln'; src: string }
  | { kind: 'lns'; src: string }
  | { kind: 'cp'; src: string }
  | { kind: 'write'; src: string }
  | { kind: 'cat'; src: string }
  | { kind: 'mv'; src: string }
  | { kind: 'rm'; src: string };

export type DirEntry =
  { name: string; kind: 'hard'; ino: number } | { name: string; kind: 'sym'; target: string };
export interface Inode {
  ino: number;
  links: number;
  /** Content version: increases with every write. */
  version: number;
}
export interface State {
  entries: DirEntry[];
  inodes: Inode[];
  nextIno: number;
  /** Entry names touched by the last action. */
  touched: string[];
  /** Outcome of the last `cat` (shown under the directory). */
  result: {
    name: string;
    outcome: 'ok' | 'dangling' | 'loop';
    ino?: number;
    version?: number;
    via: string[];
  } | null;
}

export const LIMITS = { maxActions: 40, maxHops: 8 } as const;

export const initialState = (): State => ({
  entries: [],
  inodes: [],
  nextIno: 101,
  touched: [],
  result: null,
});

const freeName = (s: State) => NAMES.find((n) => !s.entries.some((e) => e.name === n));

/** Follow symbolic links like the kernel does, giving up after a fixed number of hops (ELOOP). */
export function follow(s: State, name: string) {
  const via: string[] = [];
  let cur = name;
  for (let hop = 0; hop <= LIMITS.maxHops; hop++) {
    const e = s.entries.find((x) => x.name === cur);
    if (!e) return { outcome: 'dangling' as const, via, missing: cur };
    if (e.kind === 'hard') return { outcome: 'ok' as const, via, ino: e.ino };
    via.push(cur);
    cur = e.target;
  }
  return { outcome: 'loop' as const, via, missing: cur };
}

type P = Record<string, string | number>;
interface R {
  state: State;
  key: StringKey;
  params?: P;
  marks: string[];
}

function apply(s: State, a: Action): R {
  const noop = (key: StringKey, params?: P): R => ({
    state: { ...s, touched: [], result: null },
    key,
    params,
    marks: [],
  });
  const base = { ...s, touched: [] as string[], result: null };
  if (a.kind !== 'create' && !s.entries.some((e) => e.name === a.src))
    return noop('step.nosrc', { src: a.src });
  const fresh = freeName(s);
  const needsName =
    a.kind === 'create' ||
    a.kind === 'ln' ||
    a.kind === 'lns' ||
    a.kind === 'cp' ||
    a.kind === 'mv';
  if (needsName && !fresh) return noop('step.full');

  const src = a.kind === 'create' ? undefined : s.entries.find((e) => e.name === a.src)!;
  const ino = (n: number) => s.inodes.find((i) => i.ino === n)!;
  const bump = (n: number, d: number, v = 0) =>
    s.inodes.map((i) => (i.ino === n ? { ...i, links: i.links + d, version: i.version + v } : i));

  switch (a.kind) {
    case 'create':
      return {
        state: {
          ...base,
          entries: [...s.entries, { name: fresh!, kind: 'hard', ino: s.nextIno }],
          inodes: [...s.inodes, { ino: s.nextIno, links: 1, version: 1 }],
          nextIno: s.nextIno + 1,
          touched: [fresh!],
        },
        key: 'step.create',
        params: { name: fresh!, ino: s.nextIno },
        marks: ['create'],
      };
    case 'ln':
      if (src!.kind === 'sym') return noop('step.lnSym', { src: a.src });
      return {
        state: {
          ...base,
          entries: [...s.entries, { name: fresh!, kind: 'hard', ino: src!.ino }],
          inodes: bump(src!.ino, 1),
          touched: [fresh!],
        },
        key: 'step.ln',
        params: { name: fresh!, src: a.src, ino: src!.ino, n: ino(src!.ino).links + 1 },
        marks: ['link'],
      };
    case 'lns':
      return {
        state: {
          ...base,
          entries: [...s.entries, { name: fresh!, kind: 'sym', target: a.src }],
          touched: [fresh!],
        },
        key: 'step.lns',
        params: { name: fresh!, src: a.src },
        marks: ['symlink'],
      };
    case 'cp': {
      const r = follow(s, a.src);
      if (r.outcome === 'loop') return noop('step.cpLoop', { src: a.src });
      if (r.outcome !== 'ok') return noop('step.cpFail', { src: a.src });
      return {
        state: {
          ...base,
          entries: [...s.entries, { name: fresh!, kind: 'hard', ino: s.nextIno }],
          inodes: [...s.inodes, { ino: s.nextIno, links: 1, version: ino(r.ino).version }],
          nextIno: s.nextIno + 1,
          touched: [fresh!],
        },
        key: 'step.cp',
        params: { name: fresh!, src: a.src, ino: s.nextIno },
        marks: ['copy'],
      };
    }
    case 'write': {
      const r = follow(s, a.src);
      if (r.outcome === 'loop') return noop('step.writeLoop', { src: a.src });
      if (r.outcome === 'dangling') {
        // open(O_CREAT | O_WRONLY) on a dangling symlink creates the file the link names
        // (like echo v1 > b): the link works again. Without O_CREAT it would fail with ENOENT.
        const made = r.missing;
        return {
          state: {
            ...base,
            entries: [...s.entries, { name: made, kind: 'hard', ino: s.nextIno }],
            inodes: [...s.inodes, { ino: s.nextIno, links: 1, version: 1 }],
            nextIno: s.nextIno + 1,
            touched: [a.src, ...r.via, made],
          },
          key: 'step.writeCreate',
          params: { src: a.src, missing: made, ino: s.nextIno },
          marks: ['create', 'write'],
        };
      }
      const names = s.entries
        .filter((e) => e.kind === 'hard' && e.ino === r.ino)
        .map((e) => e.name);
      return {
        state: { ...base, inodes: bump(r.ino, 0, 1), touched: [a.src, ...names] },
        key: 'step.write',
        params: { src: a.src, ino: r.ino, v: ino(r.ino).version + 1, n: names.length },
        marks: ['write'],
      };
    }
    case 'cat': {
      const r = follow(s, a.src);
      const result: State['result'] =
        r.outcome === 'ok'
          ? { name: a.src, outcome: 'ok', ino: r.ino, version: ino(r.ino).version, via: r.via }
          : { name: a.src, outcome: r.outcome, via: r.via };
      const key: StringKey =
        r.outcome === 'ok'
          ? r.via.length
            ? 'step.catSym'
            : 'step.cat'
          : r.outcome === 'loop'
            ? 'step.catLoop'
            : 'step.catDangling';
      return {
        state: { ...base, result, touched: [a.src, ...r.via] },
        key,
        params: {
          src: a.src,
          ino: r.outcome === 'ok' ? r.ino : 0,
          v: r.outcome === 'ok' ? ino(r.ino).version : 0,
          missing: r.outcome === 'ok' ? '' : r.missing,
        },
        marks: ['read', r.outcome === 'ok' ? 'read-ok' : 'read-fail'],
      };
    }
    case 'mv': {
      const entries = s.entries.map((e) => (e.name === a.src ? { ...e, name: fresh! } : e));
      const after = { ...s, entries };
      const others = s.entries.filter((e) => e.kind === 'sym' && e.name !== a.src);
      // Count as rm does (Fix16 L-U21-02): only links that worked before and do not now.
      const broken = others.filter(
        (e) => follow(s, e.name).outcome === 'ok' && follow(after, e.name).outcome !== 'ok',
      ).length;
      // links that stored the old name but led nowhere already: nothing changes for them
      const stored = others.some((e) => e.kind === 'sym' && e.target === a.src);
      // A dangling link renamed onto the name its path ends at now leads back to itself.
      const loops = follow(after, fresh!).outcome === 'loop' && follow(s, a.src).outcome !== 'loop';
      return {
        state: { ...base, entries, touched: [fresh!] },
        key: broken
          ? 'step.mv'
          : stored
            ? loops
              ? 'step.mvStaleLoop'
              : 'step.mvStale'
            : loops
              ? 'step.mvLoop'
              : 'step.mvNoLinks',
        params: broken ? { src: a.src, name: fresh!, n: broken } : { src: a.src, name: fresh! },
        marks: ['rename'],
      };
    }
    case 'rm': {
      const entries = s.entries.filter((e) => e !== src);
      // Symbolic links name a path, not an inode: removing *any* name (even one whose inode lives
      // on, or another symlink in a chain) can break them. Count only links that worked before.
      const dangling = entries.filter(
        (e) =>
          e.kind === 'sym' &&
          follow(s, e.name).outcome === 'ok' &&
          follow({ ...s, entries }, e.name).outcome !== 'ok',
      ).length;
      if (src!.kind === 'sym') {
        return {
          state: { ...base, entries },
          key: dangling ? 'step.rmSymDangling' : 'step.rmSym',
          params: { src: a.src, target: src!.target, n: dangling },
          marks: ['unlink'],
        };
      }
      const left = ino(src!.ino).links - 1;
      const inodes = left === 0 ? s.inodes.filter((i) => i.ino !== src!.ino) : bump(src!.ino, -1);
      return {
        state: { ...base, entries, inodes },
        key:
          left === 0
            ? dangling
              ? 'step.rmFreedDangling'
              : 'step.rmFreed'
            : dangling
              ? 'step.rmKeptDangling'
              : 'step.rmKept',
        // `n` is the count the sentence names: dangling links, or else the links left
        params:
          dangling > 0
            ? { src: a.src, n: dangling, links: left, ino: src!.ino }
            : { src: a.src, n: left, ino: src!.ino },
        marks: ['unlink'],
      };
    }
  }
}

/** Steps that add a name, and their variant that also says a dangling symbolic link now works. */
const REVIVE: Partial<Record<StringKey, StringKey>> = {
  'step.create': 'step.createRevive',
  'step.ln': 'step.lnRevive',
  'step.lns': 'step.lnsRevive',
  'step.cp': 'step.cpRevive',
  'step.mv': 'step.mvRevive',
  'step.mvNoLinks': 'step.mvNoLinksRevive',
};

/** True if a symbolic link that dangled before the step reaches a file after it (Fix10 U10-2). */
export function revivesLinks(before: State, after: State): boolean {
  return before.entries.some(
    (e) =>
      e.kind === 'sym' &&
      follow(before, e.name).outcome === 'dangling' &&
      after.entries.some((x) => x.name === e.name && x.kind === 'sym') &&
      follow(after, e.name).outcome === 'ok',
  );
}

export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      const revive = REVIVE[r.key];
      const key = revive && revivesLinks(state, r.state) ? revive : r.key;
      return { state: r.state, narration: { key, params: r.params }, marks: r.marks };
    },
  );
}
