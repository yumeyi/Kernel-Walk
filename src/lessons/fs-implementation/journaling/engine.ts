import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/** `journal` logs data and metadata (ext4 `data=journal`); `ordered` and `writeback` log metadata only. */
export type Mode = 'none' | 'journal' | 'ordered' | 'writeback';
export const MODES: Mode[] = ['none', 'journal', 'ordered', 'writeback'];

/** Home-location blocks touched when a file grows by one block. */
export interface Home {
  inode: boolean;
  bitmap: boolean;
  data: boolean;
}
export type Verdict = 'old' | 'new' | 'dangling' | 'leak' | 'garbage';

export interface State {
  mode: Mode;
  home: Home;
  /** Journal area contents, in write order. */
  log: ('begin' | 'inode' | 'bitmap' | 'data' | 'commit')[];
  /** Short label for the current phase. */
  phase: 'update' | 'crash' | 'recovery' | 'result';
  verdict: Verdict;
  /** Blocks read during recovery: the whole disk for fsck, only the log for a journal. */
  recoveryReads: number | null;
  crashed: boolean;
}

export const DISK_BLOCKS = 4096;

/**
 * Steps of the update. Without a journal: three in-place writes. Full journal: log, commit,
 * checkpoint, free. `ordered` writes the data block home before logging the metadata;
 * `writeback` lets the flusher write it whenever, here after the commit and checkpoint.
 */
export const SEQUENCE: Record<Mode, string[]> = {
  none: ['w.inode', 'w.bitmap', 'w.data'],
  journal: [
    'j.begin',
    'j.inode',
    'j.bitmap',
    'j.data',
    'j.commit',
    'c.inode',
    'c.bitmap',
    'c.data',
    'j.free',
  ],
  ordered: [
    'o.data',
    'j.begin',
    'j.inode',
    'j.bitmap',
    'j.commit',
    'c.inode',
    'c.bitmap',
    'j.free',
  ],
  writeback: [
    'j.begin',
    'j.inode',
    'j.bitmap',
    'j.commit',
    'c.inode',
    'c.bitmap',
    'wb.data',
    'j.free',
  ],
};

export const maxCrash = (m: Mode) => SEQUENCE[m].length;

export function verdict(h: Home): Verdict {
  if (h.inode && h.bitmap) return h.data ? 'new' : 'garbage';
  if (h.inode && !h.bitmap) return 'dangling';
  if (!h.inode && h.bitmap) return 'leak';
  return 'old';
}

/**
 * Can replaying the committed log fix every home block that is still old? `full`: yes; `meta`:
 * only the metadata, the data block was not logged; `null`: nothing committed or nothing to fix.
 */
export function redo(s: Pick<State, 'home' | 'log'>): 'full' | 'meta' | null {
  if (!s.log.includes('commit')) return null;
  const missing = (['inode', 'bitmap', 'data'] as const).filter((b) => !s.home[b]);
  if (missing.length === 0) return null;
  return missing.every((b) => s.log.includes(b)) ? 'full' : 'meta';
}

const KEY_OF = (k: string) => `step.${k}` as StringKey;

export function simulate(mode: Mode, crashAfter: number): Trace<State, StringKey> {
  const total = maxCrash(mode);
  const crash = Math.min(
    total,
    Math.max(0, Math.round(Number.isFinite(crashAfter) ? crashAfter : total)),
  );
  let s: State = {
    mode,
    home: { inode: false, bitmap: false, data: false },
    log: [],
    phase: 'update',
    verdict: 'old',
    recoveryReads: null,
    crashed: false,
  };
  const steps: Step<State, StringKey>[] = [];
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params: Record<string, string | number> = {},
  ) => {
    s = { ...s, ...patch };
    s = { ...s, verdict: verdict(s.home) };
    steps.push({ state: s, narration: { key, params: { crash, total, ...params } }, marks });
  };

  push(`init.${mode}` as StringKey, mode === 'none' ? [] : ['init'], {});
  SEQUENCE[mode].slice(0, crash).forEach((k, i) => {
    // each write has its own line: w.inode -> write-inode, j.bitmap -> log-bitmap, c.data -> ckpt-data
    const what = k.slice(2);
    const mark = k.startsWith('j.')
      ? k === 'j.commit'
        ? 'commit'
        : k === 'j.free'
          ? 'free'
          : k === 'j.begin'
            ? 'log'
            : `log-${what}`
      : k.startsWith('c.')
        ? `ckpt-${what}`
        : k === 'o.data'
          ? 'ord-data'
          : k === 'wb.data'
            ? 'wb-data'
            : `write-${what}`;
    const log =
      k === 'j.begin'
        ? [...s.log, 'begin' as const]
        : k === 'j.commit'
          ? [...s.log, 'commit' as const]
          : k.startsWith('j.') && k !== 'j.free'
            ? [...s.log, k.slice(2) as 'inode']
            : s.log;
    const home = { ...s.home };
    if (k === 'w.inode' || k === 'c.inode') home.inode = true;
    if (k === 'w.bitmap' || k === 'c.bitmap') home.bitmap = true;
    if (k === 'w.data' || k === 'c.data' || k === 'o.data' || k === 'wb.data') home.data = true;
    push(KEY_OF(k), [mark], { home, log: k === 'j.free' ? [] : log }, { n: i + 1 });
  });

  if (crash === total) {
    push('end.complete', ['done'], { phase: 'result' }, {});
    return steps;
  }

  push('step.crash', ['crash'], { phase: 'crash', crashed: true }, {});

  let repairedDangling = false;
  if (mode === 'none') {
    // fsck: scan all metadata, then reconcile bitmap with inodes.
    push(
      'fsck.scan',
      ['fsck'],
      { phase: 'recovery', recoveryReads: DISK_BLOCKS },
      { blocks: DISK_BLOCKS },
    );
    const v = verdict(s.home);
    repairedDangling = v === 'dangling';
    if (v === 'dangling') {
      push('fsck.dangling', ['fsck'], { home: { ...s.home, bitmap: true } }, {});
    } else if (v === 'leak') {
      push('fsck.leak', ['fsck'], { home: { ...s.home, bitmap: false } }, {});
    } else if (v === 'garbage') {
      push('fsck.garbage', ['fsck'], {}, {});
    } else {
      push('fsck.clean', ['fsck'], {}, {});
    }
  } else {
    const committed = s.log.includes('commit');
    push(
      'rec.scan',
      ['rec-scan'],
      { phase: 'recovery', recoveryReads: s.log.length },
      { n: s.log.length },
    );
    if (committed) {
      // redo copies exactly the logged blocks: metadata-only modes cannot restore the data block
      const home = { ...s.home };
      for (const b of ['inode', 'bitmap', 'data'] as const) if (s.log.includes(b)) home[b] = true;
      push(
        mode === 'journal'
          ? 'rec.replay'
          : mode === 'ordered'
            ? 'rec.replayOrdered'
            : home.data
              ? 'rec.replayWritebackOk'
              : 'rec.replayWriteback',
        ['replay'],
        { home, log: [] },
        {},
      );
    } else {
      push('rec.discard', ['discard'], { log: [] }, {});
    }
  }
  // fsck "fixing" a dangling pointer marks the block used but cannot write the lost data
  const end = verdict(s.home);
  push(
    (repairedDangling && end === 'garbage'
      ? 'end.garbageAfterFsck'
      : mode === 'writeback' && end === 'garbage'
        ? 'end.garbageWriteback'
        : `end.${end}`) as StringKey,
    ['done'],
    { phase: 'result' },
    {},
  );
  return steps;
}

export function finalVerdict(mode: Mode, crash: number): Verdict {
  return simulate(mode, crash).at(-1)!.state.verdict;
}
