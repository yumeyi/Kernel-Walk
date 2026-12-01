import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['cold', 'dcache', 'hot'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'syscall' | 'lookup' | 'open' | 'read' | 'return';
export const PHASES: Phase[] = ['syscall', 'lookup', 'open', 'read', 'return'];

/** The fixed toy volume: path /home/me/a.txt, 4 KiB blocks. */
export const PATH = ['home', 'me', 'a.txt'] as const;
export const DIRS = [
  { name: '/', ino: 2, block: 100 },
  { name: 'home', ino: 11, block: 101 },
  { name: 'me', ino: 12, block: 102 },
] as const;
export const FILE = { ino: 13, size: 5000, blocks: [2000, 2001] as const };
export const READ_SIZE = 100;

export interface State {
  phase: Phase;
  /** Cached directory entries, e.g. "2/home". */
  dentries: string[];
  /** Cached buffers: "inode:11", "dir:101", "data:2000". */
  buffers: string[];
  diskReads: number;
  /** Path components resolved so far. */
  resolved: string[];
  /** Inode currently being used. */
  ino: number | null;
  fd: number | null;
  offset: number;
  /** What the last step touched, for highlighting. */
  touched: string | null;
}

const initial = (s: ScenarioId): State => ({
  phase: 'syscall',
  dentries: s === 'cold' ? [] : ['2/home', '11/me', '12/a.txt'],
  buffers:
    s === 'cold'
      ? []
      : s === 'dcache'
        ? ['inode:13']
        : [
            'inode:2',
            'dir:100',
            'inode:11',
            'dir:101',
            'inode:12',
            'dir:102',
            'inode:13',
            'data:2000',
          ],
  diskReads: 0,
  resolved: [],
  ino: null,
  fd: null,
  offset: 0,
  touched: null,
});

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  let s = initial(scenario);
  const steps: Step<State, StringKey>[] = [];
  const push = (
    key: StringKey,
    marks: string[],
    patch: Partial<State>,
    params?: Record<string, string | number>,
  ) => {
    // `touched` names what this step touched in a cache: unless the step sets it, nothing
    s = { ...s, touched: null, ...patch };
    steps.push({ state: s, narration: { key, params }, marks });
  };
  /** Read a block through the buffer cache; counts a disk read on a miss. */
  const fetch = (
    id: string,
    hit: StringKey,
    miss: StringKey,
    mark: string,
    params: Record<string, string | number>,
  ) => {
    if (s.buffers.includes(id)) push(hit, [mark], { touched: id }, params);
    else
      push(
        miss,
        [mark],
        { buffers: [...s.buffers, id], diskReads: s.diskReads + 1, touched: id },
        params,
      );
  };

  push('step.init', ['init'], { phase: 'syscall' }, { path: '/' + PATH.join('/') });
  push('step.syscall', ['open'], { phase: 'syscall' }, { path: '/' + PATH.join('/') });

  // Path resolution: one component at a time, starting at the root inode.
  let cur: number = DIRS[0].ino;
  push('step.start', ['walk'], { phase: 'lookup', ino: cur }, { ino: cur });
  PATH.forEach((name, i) => {
    const key = `${cur}/${name}`;
    const next = i < DIRS.length - 1 ? DIRS[i + 1]!.ino : FILE.ino;
    if (s.dentries.includes(key)) {
      push(
        'step.dentryHit',
        // dir_lookup() answers from the dentry cache
        ['dentry'],
        { resolved: [...s.resolved, name], ino: next, touched: key },
        { name, ino: next },
      );
    } else {
      const d = DIRS[i]!;
      // the root's inode comes from root_inode(); deeper directories' from the previous iget()
      fetch(`inode:${d.ino}`, 'step.dirInodeHit', 'step.dirInodeRead', i === 0 ? 'root' : 'inode', {
        ino: d.ino,
        name: d.name,
      });
      fetch(`dir:${d.block}`, 'step.dirBlockHit', 'step.dirBlockRead', 'dirblock', {
        block: d.block,
        name,
        ino: next,
      });
      push(
        'step.found',
        // dir_lookup() is what returns the inode number of this component
        ['dirblock'],
        {
          resolved: [...s.resolved, name],
          ino: next,
          dentries: [...s.dentries, key],
          touched: key,
        },
        { name, ino: next },
      );
    }
    cur = next;
  });

  push('step.fileInodeStart', ['inode'], { phase: 'open' }, { ino: FILE.ino });
  fetch(`inode:${FILE.ino}`, 'step.fileInodeHit', 'step.fileInodeRead', 'inode', {
    ino: FILE.ino,
    size: FILE.size,
  });
  push('step.perm', ['perm'], {}, {});
  push('step.tables', ['table'], { fd: 3, offset: 0 }, { fd: 3 });
  push('step.openDone', ['fd'], { phase: 'open' }, { fd: 3, reads: s.diskReads });

  push('step.readStart', ['read'], { phase: 'read' }, { fd: 3, n: READ_SIZE });
  push('step.map', ['map'], {}, { off: 0, k: 0, block: FILE.blocks[0] });
  fetch(`data:${FILE.blocks[0]}`, 'step.dataHit', 'step.dataRead', 'dataread', {
    block: FILE.blocks[0],
  });
  push('step.copy', ['copy'], { offset: READ_SIZE }, { n: READ_SIZE, off: READ_SIZE });
  push('step.readDone', ['ret'], { phase: 'return' }, { n: READ_SIZE, reads: s.diskReads });
  return steps;
}
