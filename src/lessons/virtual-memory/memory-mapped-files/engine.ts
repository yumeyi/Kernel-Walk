import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Memory-mapped files. One file of 4 pages lives on disk; the kernel keeps one copy of each page in
 * a shared page cache. Two processes (A, B) can map the file (shared or private) and also use
 * read()/write() on it. The script of operations drives everything.
 *
 * Data is modeled as a version number per page, so that “who sees whose write” is visible.
 * Simplifications: no cache eviction (the cache holds at most 4 file pages plus 8 private copies =
 * 12 frames, so memory never runs out), no TLB, whole-page granularity, the mapping always covers
 * the entire file at virtual page i = file page i, and the first write after msync is detected by
 * write-protecting the page (as real kernels do to track dirtiness).
 */

export const FILE_PAGES = 4;
export const FRAMES = 12;
export const MAX_OPS = 16;

export type Pid = 'A' | 'B';
export type Mode = 'shared' | 'private';

export type Op =
  | { kind: 'map'; pid: Pid; mode: Mode }
  | { kind: 'unmap'; pid: Pid }
  | { kind: 'access'; pid: Pid; write: boolean; page: number }
  | { kind: 'syscall'; pid: Pid; write: boolean; page: number }
  | { kind: 'sync' };

export interface MapInput {
  ops: Op[];
}

export interface Pte {
  present: boolean;
  frame: number | null;
  writable: boolean;
}

export interface FrameInfo {
  kind: 'free' | 'cache' | 'private';
  /** File page held (cache) or shadowed (private). */
  page: number;
  /** Owner of a private copy. */
  owner: Pid | null;
  version: number;
  /** Cache frames only: modified since the last write-back. */
  dirty: boolean;
}

export type Stage =
  | 'idle'
  | 'access'
  | 'ok'
  | 'major-fault'
  | 'cache-miss'
  | 'minor-fault'
  | 'loaded'
  | 'mapped'
  | 'wp-fault'
  | 'cow-copy'
  | 'segv'
  | 'sync'
  | 'map'
  | 'unmap'
  | 'syscall'
  | 'copy'
  | 'ignored';

export interface Stats {
  majorFaults: number;
  minorFaults: number;
  diskReads: number;
  diskWrites: number;
  /** Kernel→user or user→kernel buffer copies done by read()/write(). */
  bufferCopies: number;
  /** Page copies made for private mappings. */
  cowCopies: number;
  syscalls: number;
}

export interface MapState {
  index: number;
  stage: Stage;
  op: Op | null;
  frames: FrameInfo[];
  /** Frame holding each file page in the page cache, or null. */
  cache: (number | null)[];
  disk: number[];
  maps: Record<Pid, Mode | null>;
  pte: Record<Pid, Pte[]>;
  focus: { pid: Pid; page: number } | null;
  /** The version a read observed (or a write produced) in the latest step. */
  seen: number | null;
  stats: Stats;
}

const clampInt = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? Math.round(v) : lo));

export function normalize(input: MapInput): MapInput {
  return {
    ops: (input?.ops ?? []).slice(0, MAX_OPS).map((o): Op => {
      const pid: Pid = (o as { pid?: string })?.pid === 'B' ? 'B' : 'A';
      switch (o?.kind) {
        case 'map':
          return { kind: 'map', pid, mode: o.mode === 'private' ? 'private' : 'shared' };
        case 'unmap':
          return { kind: 'unmap', pid };
        case 'sync':
          return { kind: 'sync' };
        case 'syscall':
          return {
            kind: 'syscall',
            pid,
            write: !!o.write,
            page: clampInt(o.page, 0, FILE_PAGES - 1),
          };
        default: {
          const a = o as Extract<Op, { kind: 'access' }> | undefined;
          return {
            kind: 'access',
            pid,
            write: !!a?.write,
            page: clampInt(a?.page ?? 0, 0, FILE_PAGES - 1),
          };
        }
      }
    }),
  };
}

/**
 * Parses "map A shared, B:W:1, A:R:1, read A 2, write B 0, msync, unmap A".
 * Unparsable groups are skipped.
 */
export function parseOps(text: string): Op[] {
  const out: Op[] = [];
  for (const g of text.split(/[,;\n]+/)) {
    const s = g.trim();
    let m: RegExpExecArray | null;
    if ((m = /^map\s+([ab])\s+(shared|private|s|p)$/i.exec(s))) {
      out.push({
        kind: 'map',
        pid: m[1]!.toUpperCase() as Pid,
        mode: m[2]!.toLowerCase().startsWith('s') ? 'shared' : 'private',
      });
    } else if ((m = /^unmap\s+([ab])$/i.exec(s))) {
      out.push({ kind: 'unmap', pid: m[1]!.toUpperCase() as Pid });
    } else if (/^(msync|sync)$/i.test(s)) {
      out.push({ kind: 'sync' });
    } else if ((m = /^(read|write)\s+([ab])\s+(\d+)$/i.exec(s))) {
      out.push({
        kind: 'syscall',
        pid: m[2]!.toUpperCase() as Pid,
        write: m[1]!.toLowerCase() === 'write',
        page: Number(m[3]),
      });
    } else if ((m = /^([ab])\s*[: ]\s*([rw])\s*[: ]\s*(\d+)$/i.exec(s))) {
      out.push({
        kind: 'access',
        pid: m[1]!.toUpperCase() as Pid,
        write: m[2]!.toUpperCase() === 'W',
        page: Number(m[3]),
      });
    }
  }
  return out;
}

export function formatOps(ops: Op[]): string {
  return (
    ops
      .map((o) => {
        switch (o.kind) {
          case 'map':
            return `map ${o.pid} ${o.mode}`;
          case 'unmap':
            return `unmap ${o.pid}`;
          case 'sync':
            return 'msync';
          case 'syscall':
            return `${o.write ? 'write' : 'read'} ${o.pid} ${o.page}`;
          case 'access':
            return `${o.pid}:${o.write ? 'W' : 'R'}:${o.page}`;
        }
      })
      // i18n-ok: written back into the input box, which parses commas
      .join(', ')
  );
}

const emptyPtes = (): Pte[] =>
  Array.from({ length: FILE_PAGES }, () => ({ present: false, frame: null, writable: false }));

export function simulate(raw: MapInput): Trace<MapState, StringKey> {
  const input = normalize(raw);
  let s: MapState = {
    index: -1,
    stage: 'idle',
    op: null,
    frames: Array.from({ length: FRAMES }, () => ({
      kind: 'free' as const,
      page: 0,
      owner: null,
      version: 0,
      dirty: false,
    })),
    cache: Array.from({ length: FILE_PAGES }, () => null),
    disk: Array.from({ length: FILE_PAGES }, () => 1),
    maps: { A: null, B: null },
    pte: { A: emptyPtes(), B: emptyPtes() },
    focus: null,
    seen: null,
    stats: {
      majorFaults: 0,
      minorFaults: 0,
      diskReads: 0,
      diskWrites: 0,
      bufferCopies: 0,
      cowCopies: 0,
      syscalls: 0,
    },
  };
  const steps: Step<MapState, StringKey>[] = [];
  const push = (
    patch: Partial<MapState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    // Snapshots are immutable by contract; freezing makes an accidental mutation fail loudly.
    for (const a of [s.frames, s.cache, s.disk, s.pte.A, s.pte.B]) Object.freeze(a);
    Object.freeze(s.pte);
    Object.freeze(s.maps);
    Object.freeze(s.stats);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };

  const setFrame = (f: number, patch: Partial<FrameInfo>): FrameInfo[] =>
    s.frames.map((x, i) => (i === f ? { ...x, ...patch } : x));
  const setPte = (pid: Pid, page: number, e: Partial<Pte>): MapState['pte'] => ({
    ...s.pte,
    [pid]: s.pte[pid].map((x, i) => (i === page ? { ...x, ...e } : x)),
  });
  const freeFrame = () => s.frames.findIndex((f) => f.kind === 'free');
  const stat = (d: Partial<Record<keyof Stats, number>>): Stats => {
    const n = { ...s.stats };
    for (const k of Object.keys(d) as (keyof Stats)[]) n[k] += d[k]!;
    return n;
  };

  push({}, 'step.start', { pages: FILE_PAGES }, []);

  // Each write to a file page gets a version number of its own, wherever the copy lives (page
  // cache or a private copy): two different contents never share a number (Fix16 L-U16-V-01).
  const lastVersion = Array.from({ length: FILE_PAGES }, () => 1);
  const bump = (page: number) => ++lastVersion[page]!;
  /** Loads file page `page` into the cache (one disk read). Returns the new frame. */
  const loadPage = (page: number, pid: Pid, stage: Stage, marks: string[]): number => {
    const f = freeFrame();
    push(
      {
        stage,
        frames: setFrame(f, {
          kind: 'cache',
          page,
          owner: null,
          version: s.disk[page]!,
          dirty: false,
        }),
        cache: s.cache.map((c, i) => (i === page ? f : c)),
        stats: stat({ diskReads: 1 }),
      },
      'step.load',
      { p: page, f, v: s.disk[page]!, pid },
      marks,
    );
    return f;
  };

  input.ops.forEach((op, index) => {
    // mmap, munmap and msync are system calls too, even when the kernel then rejects them.
    const isCall = op.kind === 'map' || op.kind === 'unmap' || op.kind === 'sync';
    const common = {
      index,
      op,
      focus: null,
      seen: null,
      stats: isCall ? stat({ syscalls: 1 }) : s.stats,
    };
    if (op.kind === 'map') {
      if (s.maps[op.pid]) {
        push({ ...common, stage: 'ignored' }, 'step.ignoreMap', { pid: op.pid }, []);
        return;
      }
      push(
        {
          ...common,
          stage: 'map',
          maps: { ...s.maps, [op.pid]: op.mode },
          pte: { ...s.pte, [op.pid]: emptyPtes() },
        },
        op.mode === 'shared' ? 'step.mapShared' : 'step.mapPrivate',
        { pid: op.pid, n: FILE_PAGES },
        ['map'],
      );
      return;
    }
    if (op.kind === 'unmap') {
      if (!s.maps[op.pid]) {
        push({ ...common, stage: 'ignored' }, 'step.ignoreUnmap', { pid: op.pid }, []);
        return;
      }
      let frames = s.frames;
      let freed = 0;
      for (const e of s.pte[op.pid])
        if (e.present && frames[e.frame!]!.kind === 'private') {
          frames = frames.map((x, i) =>
            i === e.frame
              ? { kind: 'free' as const, page: 0, owner: null, version: 0, dirty: false }
              : x,
          );
          freed++;
        }
      push(
        {
          ...common,
          stage: 'unmap',
          maps: { ...s.maps, [op.pid]: null },
          pte: { ...s.pte, [op.pid]: emptyPtes() },
          frames,
        },
        'step.unmap',
        { pid: op.pid, n: freed },
        ['unmap'],
      );
      return;
    }
    if (op.kind === 'sync') {
      const dirty = s.frames
        .map((f, i) => ({ f, i }))
        .filter(({ f }) => f.kind === 'cache' && f.dirty);
      let frames = s.frames;
      const disk = s.disk.slice();
      for (const { f, i } of dirty) {
        disk[f.page] = f.version;
        frames = frames.map((x, j) => (j === i ? { ...x, dirty: false } : x));
      }
      // Write-protect again so the next store is noticed and the page is marked dirty once more.
      const wp = (t: Pte[]): Pte[] =>
        t.map((e) =>
          e.present && frames[e.frame!]!.kind === 'cache' ? { ...e, writable: false } : e,
        );
      push(
        {
          ...common,
          stage: 'sync',
          frames,
          disk,
          pte: { A: wp(s.pte.A), B: wp(s.pte.B) },
          stats: stat({ diskWrites: dirty.length, syscalls: 1 }),
        },
        dirty.length ? 'step.sync' : 'step.syncClean',
        { n: dirty.length },
        ['sync'],
      );
      return;
    }

    const { pid, write, page } = op;
    const focus = { pid, page };

    if (op.kind === 'syscall') {
      push(
        { ...common, stage: 'syscall', focus, stats: stat({ syscalls: 1 }) },
        write ? 'step.sysWrite' : 'step.sysRead',
        { pid, p: page },
        [write ? 'sys-write' : 'sys-read'],
      );
      let f = s.cache[page];
      if (f === null || f === undefined) {
        push({ stage: 'cache-miss' }, 'step.cacheMiss', { p: page }, [
          write ? 'load-write' : 'load-read',
        ]);
        f = loadPage(page, pid, 'loaded', [write ? 'load-write' : 'load-read']);
      }
      if (write) {
        const v = bump(page);
        push(
          {
            stage: 'copy',
            frames: setFrame(f, { version: v, dirty: true }),
            stats: stat({ bufferCopies: 1 }),
            seen: v,
          },
          'step.copyIn',
          { pid, p: page, f, v },
          ['copy-in'],
        );
      } else {
        push(
          { stage: 'copy', stats: stat({ bufferCopies: 1 }), seen: s.frames[f]!.version },
          'step.copyOut',
          { pid, p: page, f, v: s.frames[f]!.version },
          ['copy-out'],
        );
      }
      return;
    }

    // memory access through the mapping
    push(
      { ...common, stage: 'access', focus },
      write ? 'step.accessW' : 'step.accessR',
      { pid, p: page },
      ['access'],
    );
    const mode = s.maps[pid];
    if (!mode) {
      // no PTE, so the MMU traps; the kernel's find_vma() finds no mapping
      push({ stage: 'segv' }, 'step.segv', { pid, p: page }, ['trap', 'segv']);
      return;
    }
    const e = s.pte[pid][page]!;

    if (e.present && (!write || e.writable)) {
      const fr = s.frames[e.frame!]!;
      if (write) {
        // Hardware sets the dirty bit; the version bump stands for the new data.
        const v = bump(page);
        push(
          { stage: 'ok', frames: setFrame(e.frame!, { version: v }), seen: v },
          'step.okW',
          { pid, p: page, f: e.frame!, v },
          ['hit'],
        );
      } else {
        push(
          { stage: 'ok', seen: fr.version },
          'step.okR',
          { pid, p: page, f: e.frame!, v: fr.version },
          ['hit'],
        );
      }
      return;
    }

    if (e.present) {
      // Present but read-only and the access is a write: write-protect fault.
      const f = e.frame!;
      if (mode === 'shared') {
        push(
          { stage: 'wp-fault', stats: stat({ minorFaults: 1 }) },
          'step.wpShared',
          { pid, p: page, f },
          ['trap', 'wp'],
        );
        const v = bump(page);
        push(
          {
            stage: 'mapped',
            frames: setFrame(f, { dirty: true, version: v }),
            pte: setPte(pid, page, { writable: true }),
            seen: v,
          },
          'step.wpDone',
          { pid, p: page, f, v },
          ['wp-shared', 'restart-wp'],
        );
      } else {
        push(
          { stage: 'wp-fault', stats: stat({ minorFaults: 1 }) },
          'step.wpPrivate',
          { pid, p: page, f },
          ['trap', 'wp'],
        );
        const nf = freeFrame();
        const v = bump(page);
        push(
          {
            stage: 'cow-copy',
            frames: setFrame(nf, { kind: 'private', page, owner: pid, version: v, dirty: false }),
            pte: setPte(pid, page, { frame: nf, writable: true }),
            stats: stat({ cowCopies: 1 }),
            seen: v,
          },
          'step.privCopy',
          { pid, p: page, from: f, f: nf, v },
          ['cow-wp', 'restart-wp'],
        );
      }
      return;
    }

    // not present: fault, find the page in the cache or read it from disk
    const cached = s.cache[page];
    if (cached === null || cached === undefined) {
      push(
        { stage: 'major-fault', stats: stat({ majorFaults: 1 }) },
        'step.majorFault',
        { pid, p: page },
        ['trap', 'fault'],
      );
    } else {
      push(
        { stage: 'minor-fault', stats: stat({ minorFaults: 1 }) },
        'step.minorFault',
        { pid, p: page, f: cached },
        ['trap', 'fault', 'minor'],
      );
    }
    const f = cached ?? loadPage(page, pid, 'loaded', ['load-fault']);
    const fr = s.frames[f]!;
    if (!write) {
      push(
        {
          stage: 'mapped',
          pte: setPte(pid, page, { present: true, frame: f, writable: false }),
          seen: fr.version,
        },
        'step.mapRead',
        { pid, p: page, f, v: fr.version },
        ['install-ro', 'restart-fault'],
      );
    } else if (mode === 'shared') {
      const v = bump(page);
      push(
        {
          stage: 'mapped',
          frames: setFrame(f, { dirty: true, version: v }),
          pte: setPte(pid, page, { present: true, frame: f, writable: true }),
          seen: v,
        },
        'step.mapWriteShared',
        { pid, p: page, f, v },
        ['install-rw', 'restart-fault'],
      );
    } else {
      const nf = freeFrame();
      const v = bump(page);
      push(
        {
          stage: 'cow-copy',
          frames: setFrame(nf, { kind: 'private', page, owner: pid, version: v, dirty: false }),
          pte: setPte(pid, page, { present: true, frame: nf, writable: true }),
          stats: stat({ cowCopies: 1 }),
          seen: v,
        },
        'step.mapWritePrivate',
        { pid, p: page, from: f, f: nf, v },
        ['cow-fault', 'restart-fault'],
      );
    }
  });
  push({ stage: 'idle', op: null, focus: null, seen: null }, 'step.done', {}, []);
  return steps;
}
