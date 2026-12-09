import { buildActionTrace } from '@/engine/actionTrace';
import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export type FileName = 'notes' | 'log';

/** User-triggered system calls. `proc` is an index into `State.procs`. */
export type Action =
  | { kind: 'open'; proc: number; file: FileName }
  | { kind: 'read'; proc: number; fd: number }
  | { kind: 'dup'; proc: number; fd: number }
  | { kind: 'fork'; proc: number }
  | { kind: 'close'; proc: number; fd: number };

export interface Proc {
  pid: number;
  /** fd → system-table entry id, sorted by fd. `viaDup`: made by dup() (fork copies the flag). */
  fds: { fd: number; entry: number; viaDup?: boolean }[];
}
export interface Entry {
  id: number;
  ino: number;
  offset: number;
  /** Number of descriptors (across all processes) that point at this entry. */
  refs: number;
}
export interface Inode {
  ino: number;
  name: string;
  size: number;
  /** Number of system-table entries that point at this inode. */
  opens: number;
}
export interface State {
  procs: Proc[];
  entries: Entry[];
  inodes: Inode[];
  nextEntry: number;
  nextPid: number;
  /** Entry id touched by the last action (for highlighting). */
  touched: number | null;
}

export const LIMITS = { maxActions: 40, maxProcs: 3, maxFds: 8, firstFd: 3, readSize: 10 } as const;

export const FILES: Record<FileName, { ino: number; name: string; size: number }> = {
  notes: { ino: 12, name: 'notes.txt', size: 35 },
  log: { ino: 40, name: 'log.txt', size: 20 },
};

export function initialState(): State {
  return {
    procs: [{ pid: 100, fds: [] }],
    entries: [],
    inodes: Object.values(FILES).map((f) => ({ ...f, opens: 0 })),
    nextEntry: 1,
    nextPid: 101,
    touched: null,
  };
}

/** POSIX: a new descriptor is the lowest unused number (0–2 are stdin/stdout/stderr). */
function lowestFree(p: Proc): number | null {
  for (let fd = LIMITS.firstFd; fd < LIMITS.firstFd + LIMITS.maxFds; fd++) {
    if (!p.fds.some((d) => d.fd === fd)) return fd;
  }
  return null;
}

function withFd(p: Proc, fd: number, entry: number, viaDup = false): Proc {
  const d = viaDup ? { fd, entry, viaDup } : { fd, entry };
  return { ...p, fds: [...p.fds, d].sort((a, b) => a.fd - b.fd) };
}

/**
 * Which line of shareoff.c the action corresponds to: the child (any process forked from the first),
 * a descriptor made by dup() (whatever its number), or the parent's original (before or after fork).
 */
function lineFor(op: 'read' | 'close', procIndex: number, s: State, fd: number): string {
  if (procIndex > 0) return `${op}-child`;
  if (s.procs[0]!.fds.find((d) => d.fd === fd)?.viaDup) return `${op}-dup`;
  return op === 'read' && s.procs.length > 1 ? 'read-parent' : op;
}

function setProc(s: State, i: number, p: Proc): Proc[] {
  return s.procs.map((q, j) => (j === i ? p : q));
}

type R = {
  state: State;
  key: StringKey;
  params?: Record<string, string | number>;
  marks: string[];
};

function apply(s: State, a: Action): R {
  const p = s.procs[a.proc];
  // a refused call touches no table entry: drop the previous step's highlight
  const bad = (key: StringKey, params?: R['params']): R => ({
    state: s.touched === null ? s : { ...s, touched: null },
    key,
    params,
    marks: [],
  });
  if (!p) return bad('step.badproc');

  if (a.kind === 'fork') {
    if (s.procs.length >= LIMITS.maxProcs) return bad('step.maxproc', { n: LIMITS.maxProcs });
    const child: Proc = { pid: s.nextPid, fds: p.fds.map((d) => ({ ...d })) };
    const shared = new Set(p.fds.map((d) => d.entry));
    return {
      state: {
        ...s,
        procs: [...s.procs, child],
        nextPid: s.nextPid + 1,
        entries: s.entries.map((e) =>
          shared.has(e.id)
            ? { ...e, refs: e.refs + p.fds.filter((d) => d.entry === e.id).length }
            : e,
        ),
        touched: null,
      },
      // nothing open: no entry is shared (Fix16 L-U20-05)
      key: p.fds.length === 0 ? 'step.forkEmpty' : 'step.fork',
      params: { parent: p.pid, child: child.pid, n: p.fds.length },
      marks: ['fork'],
    };
  }

  if (a.kind === 'open') {
    const fd = lowestFree(p);
    if (fd === null) return bad('step.emfile', { pid: p.pid });
    const f = FILES[a.file];
    const entry: Entry = { id: s.nextEntry, ino: f.ino, offset: 0, refs: 1 };
    const sameFile = s.entries.some((e) => e.ino === f.ino);
    return {
      state: {
        ...s,
        procs: setProc(s, a.proc, withFd(p, fd, entry.id)),
        entries: [...s.entries, entry],
        inodes: s.inodes.map((n) => (n.ino === f.ino ? { ...n, opens: n.opens + 1 } : n)),
        nextEntry: s.nextEntry + 1,
        touched: entry.id,
      },
      key: sameFile ? 'step.openAgain' : 'step.open',
      params: { pid: p.pid, fd, name: f.name, entry: entry.id },
      marks: ['open'],
    };
  }

  const d = p.fds.find((x) => x.fd === a.fd);
  if (!d) return bad('step.badfd', { pid: p.pid, fd: a.fd });
  const e = s.entries.find((x) => x.id === d.entry)!;

  if (a.kind === 'read') {
    const size = s.inodes.find((n) => n.ino === e.ino)!.size;
    const got = Math.max(0, Math.min(LIMITS.readSize, size - e.offset));
    return {
      state: {
        ...s,
        entries: s.entries.map((x) => (x.id === e.id ? { ...x, offset: e.offset + got } : x)),
        touched: e.id,
      },
      key: got === 0 ? 'step.eof' : 'step.read',
      params: { pid: p.pid, fd: a.fd, got, from: e.offset, to: e.offset + got, entry: e.id },
      marks: [lineFor('read', a.proc, s, a.fd)],
    };
  }

  if (a.kind === 'dup') {
    const fd = lowestFree(p);
    if (fd === null) return bad('step.emfile', { pid: p.pid });
    return {
      state: {
        ...s,
        procs: setProc(s, a.proc, withFd(p, fd, e.id, true)),
        entries: s.entries.map((x) => (x.id === e.id ? { ...x, refs: x.refs + 1 } : x)),
        touched: e.id,
      },
      key: 'step.dup',
      params: { pid: p.pid, old: a.fd, fd, entry: e.id },
      marks: ['dup'],
    };
  }

  // close
  const closeMark = lineFor('close', a.proc, s, a.fd);
  const procs = setProc(s, a.proc, { ...p, fds: p.fds.filter((x) => x.fd !== a.fd) });
  if (e.refs > 1) {
    return {
      state: {
        ...s,
        procs,
        entries: s.entries.map((x) => (x.id === e.id ? { ...x, refs: x.refs - 1 } : x)),
        touched: e.id,
      },
      key: 'step.closeShared',
      params: { pid: p.pid, fd: a.fd, entry: e.id, n: e.refs - 1 },
      marks: [closeMark],
    };
  }
  return {
    state: {
      ...s,
      procs,
      entries: s.entries.filter((x) => x.id !== e.id),
      inodes: s.inodes.map((n) => (n.ino === e.ino ? { ...n, opens: n.opens - 1 } : n)),
      touched: null,
    },
    key: 'step.closeLast',
    params: { pid: p.pid, fd: a.fd, entry: e.id },
    marks: [closeMark],
  };
}

/** Pure reducer over the syscall log; invalid calls (bad fd, EMFILE) leave the state unchanged. */
export function simulate(actions: readonly Action[]): Trace<State, StringKey> {
  return buildActionTrace<State, Action, StringKey>(
    { state: initialState(), narration: { key: 'step.init' }, marks: ['init'] },
    actions.slice(0, LIMITS.maxActions),
    (state, action) => {
      const r = apply(state, action);
      return { state: r.state, narration: { key: r.key, params: r.params }, marks: r.marks };
    },
  );
}
