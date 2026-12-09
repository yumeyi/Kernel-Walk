import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['basic', 'leak', 'shell', 'fifo', 'sigpipe', 'nonblock'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase =
  'create' | 'inherit' | 'close' | 'transfer' | 'full' | 'drain' | 'eof' | 'broken';
export const PHASES: Phase[] = [
  'create',
  'inherit',
  'close',
  'transfer',
  'full',
  'drain',
  'eof',
  'broken',
];

/** Linux: a pipe holds 16 page-sized buffers (64 KiB) by default; writes ≤ PIPE_BUF are atomic. */
export const PIPE_CAPACITY = 65536;
export const PIPE_BUF = 4096;

/** What an entry in a file-descriptor table points at. */
export type Fd = 'tty-in' | 'tty-out' | 'pipe-r' | 'pipe-w' | 'fifo-r' | 'fifo-w';
export interface Proc {
  name: string;
  /** fd number → target */
  fds: Record<number, Fd>;
  /** Descriptors with O_NONBLOCK set. */
  nonblock?: number[];
  /** Status shown next to the name. */
  note:
    | 'notyet'
    | 'running'
    | 'blocked'
    | 'got-eof'
    | 'got-data'
    | 'exited'
    | 'got-eagain'
    | 'got-epipe';
}
export interface State {
  phase: Phase;
  procs: Proc[];
  /** Bytes in the kernel buffer of the pipe, or null if the pipe does not exist yet. */
  pipe: {
    data: string;
    readers: number;
    writers: number;
    /** Byte counts, for the scenario that fills the buffer (its data are not shown as text). */
    bytes?: { used: number; capacity: number };
    /** A FIFO: it has a name, so with no end open it waits to be opened (an anonymous pipe is freed). */
    named?: true;
  } | null;
  /** Lines shown on the terminal. */
  output: string[];
  /** True when something is stuck forever. */
  hung: boolean;
}

interface Scripted {
  key: StringKey;
  mark: string | string[];
  phase: Phase;
  apply: (s: State) => State;
}

/** `forked` processes only appear (with copies of the descriptors) at the fork step. */
const base = (names: string[], forked: string[]): State => ({
  phase: 'create',
  procs: names.map((name): Proc =>
    forked.includes(name)
      ? { name, fds: {}, note: 'notyet' }
      : { name, fds: { 0: 'tty-in', 1: 'tty-out' }, note: 'running' },
  ),
  pipe: null,
  output: [],
  hung: false,
});

const withProc = (s: State, name: string, f: (p: Proc) => Proc): State => ({
  ...s,
  procs: s.procs.map((p) => (p.name === name ? f(p) : p)),
});
const count = (s: State, kind: 'r' | 'w') =>
  s.procs.reduce(
    (n, p) => n + Object.values(p.fds).filter((x) => x.endsWith(`-${kind}`)).length,
    0,
  );
/** Recompute the kernel’s reference counts from the descriptor tables. */
const sync = (s: State): State =>
  s.pipe ? { ...s, pipe: { ...s.pipe, readers: count(s, 'r'), writers: count(s, 'w') } } : s;

const closeFd = (name: string, fd: number) => (s: State) =>
  sync(
    withProc(s, name, (p) => ({
      ...p,
      fds: Object.fromEntries(Object.entries(p.fds).filter(([k]) => Number(k) !== fd)) as Record<
        number,
        Fd
      >,
    })),
  );

const say = (s: State, line: string): State => ({ ...s, output: [...s.output, line] });
const setNote = (name: string, note: Proc['note']) => (s: State) =>
  withProc(s, name, (p) => ({ ...p, note }));
/** Move `n` bytes into (n > 0) or out of (n < 0) the byte-counted pipe of the nonblock scenario. */
const addBytes = (s: State, n: number): State => {
  const b = s.pipe!.bytes!;
  return { ...s, pipe: { ...s.pipe!, bytes: { ...b, used: b.used + n } } };
};
/**
 * A non-blocking write of `len` bytes on the nonblock scenario's pipe: what fits is written, but a
 * write of at most PIPE_BUF bytes is all or nothing, and nothing fits → EAGAIN (write(2), pipe(7)).
 */
export function nonblockingWrite(used: number, len: number, capacity = PIPE_CAPACITY): number {
  const free = capacity - used;
  if (len <= PIPE_BUF) return len <= free ? len : -1;
  return free > 0 ? Math.min(len, free) : -1;
}
const tryWrite = (len: number) => (s: State) => {
  const n = nonblockingWrite(s.pipe!.bytes!.used, len, s.pipe!.bytes!.capacity);
  if (n < 0) return say(setNote('process', 'got-eagain')(s), `write(${len}): EAGAIN`);
  return say(setNote('process', 'running')(addBytes(s, n)), `write(${len}) = ${n}`);
};
const drain = (len: number) => (s: State) => setNote('process', 'running')(addBytes(s, -len));

const SCRIPTS: Record<
  ScenarioId,
  {
    names: string[];
    forked?: string[];
    /** Marks of the opening step besides `init`: lines main() has already run (Fix16 L-U04-06). */
    initMarks?: string[];
    steps: Scripted[];
  }
> = {
  basic: {
    names: ['parent', 'child'],
    forked: ['child'],
    steps: [
      {
        key: 'basic.pipe',
        mark: 'pipe',
        phase: 'create',
        apply: (s) =>
          sync({
            ...withProc(s, 'parent', (p) => ({
              ...p,
              fds: { ...p.fds, 3: 'pipe-r', 4: 'pipe-w' },
            })),
            pipe: { data: '', readers: 1, writers: 1 },
          }),
      },
      {
        key: 'basic.fork',
        mark: 'fork',
        phase: 'inherit',
        apply: (s) =>
          sync(
            withProc(s, 'child', (p) => ({ ...p, note: 'running', fds: { ...s.procs[0]!.fds } })),
          ),
      },
      {
        key: 'basic.closeParentRead',
        mark: 'close-parent-read',
        phase: 'close',
        apply: closeFd('parent', 3),
      },
      {
        key: 'basic.closeChildWrite',
        mark: 'close-child-write',
        phase: 'close',
        apply: closeFd('child', 4),
      },
      {
        key: 'basic.write',
        mark: 'write',
        phase: 'transfer',
        apply: (s) => ({ ...s, pipe: { ...s.pipe!, data: 'hello' } }),
      },
      {
        key: 'basic.read',
        mark: 'read',
        phase: 'transfer',
        apply: (s) => ({
          ...withProc(s, 'child', (p) => ({ ...p, note: 'got-data' })),
          pipe: { ...s.pipe!, data: '' },
          output: ['child read: hello'],
        }),
      },
      {
        key: 'basic.childWaits',
        mark: 'eof',
        phase: 'transfer',
        apply: (s) => withProc(s, 'child', (p) => ({ ...p, note: 'blocked' })),
      },
      {
        key: 'basic.closeParentWrite',
        mark: 'close-parent-write',
        phase: 'eof',
        apply: (s) => closeFd('parent', 4)(s),
      },
      {
        key: 'basic.eof',
        mark: 'eof',
        phase: 'eof',
        // read() returning 0 is silent: the program prints nothing for EOF. The parent has gone
        // on to wait(NULL) for the child (Fix16 L-U04-04).
        apply: (s) =>
          withProc(
            withProc(s, 'child', (p) => ({ ...p, note: 'got-eof' })),
            'parent',
            (p) => ({ ...p, note: 'blocked' }),
          ),
      },
    ],
  },
  leak: {
    names: ['parent', 'child'],
    forked: ['child'],
    steps: [
      {
        key: 'basic.pipe',
        mark: 'pipe',
        phase: 'create',
        apply: (s) =>
          sync({
            ...withProc(s, 'parent', (p) => ({
              ...p,
              fds: { ...p.fds, 3: 'pipe-r', 4: 'pipe-w' },
            })),
            pipe: { data: '', readers: 1, writers: 1 },
          }),
      },
      {
        key: 'basic.fork',
        mark: 'fork',
        phase: 'inherit',
        apply: (s) =>
          sync(
            withProc(s, 'child', (p) => ({ ...p, note: 'running', fds: { ...s.procs[0]!.fds } })),
          ),
      },
      {
        key: 'leak.forgot',
        mark: ['close-parent-read', 'forgot'],
        phase: 'close',
        apply: closeFd('parent', 3),
      },
      {
        key: 'leak.write',
        mark: 'write',
        phase: 'transfer',
        apply: (s) => ({ ...s, pipe: { ...s.pipe!, data: 'hello' } }),
      },
      {
        key: 'basic.read',
        mark: 'read',
        phase: 'transfer',
        apply: (s) => ({
          ...withProc(s, 'child', (p) => ({ ...p, note: 'got-data' })),
          pipe: { ...s.pipe!, data: '' },
          output: ['got data'],
        }),
      },
      {
        key: 'leak.parentClose',
        mark: 'close-parent-write',
        phase: 'eof',
        apply: (s) => closeFd('parent', 4)(s),
      },
      {
        key: 'leak.hang',
        mark: 'read',
        phase: 'eof',
        // the child blocks in read(); the parent blocks in wait() for the child
        apply: (s) => ({
          ...withProc(
            withProc(s, 'child', (p) => ({ ...p, note: 'blocked' })),
            'parent',
            (p) => ({
              ...p,
              note: 'blocked',
            }),
          ),
          hung: true,
        }),
      },
    ],
  },
  shell: {
    names: ['shell', 'ls', 'wc'],
    forked: ['ls', 'wc'],
    steps: [
      {
        key: 'shell.pipe',
        mark: 'pipe',
        phase: 'create',
        apply: (s) =>
          sync({
            ...withProc(s, 'shell', (p) => ({ ...p, fds: { ...p.fds, 3: 'pipe-r', 4: 'pipe-w' } })),
            pipe: { data: '', readers: 1, writers: 1 },
          }),
      },
      {
        key: 'shell.fork',
        mark: 'fork',
        phase: 'inherit',
        apply: (s) =>
          sync(
            withProc(
              withProc(s, 'ls', (p) => ({ ...p, note: 'running', fds: { ...s.procs[0]!.fds } })),
              'wc',
              (p) => ({ ...p, note: 'running', fds: { ...s.procs[0]!.fds } }),
            ),
          ),
      },
      {
        key: 'shell.dup2ls',
        mark: 'dup2',
        phase: 'close',
        apply: (s) => sync(withProc(s, 'ls', (p) => ({ ...p, fds: { ...p.fds, 1: 'pipe-w' } }))),
      },
      {
        key: 'shell.dup2wc',
        mark: 'dup2-wc',
        phase: 'close',
        apply: (s) => sync(withProc(s, 'wc', (p) => ({ ...p, fds: { ...p.fds, 0: 'pipe-r' } }))),
      },
      {
        key: 'shell.closeAll',
        mark: 'close-all',
        phase: 'close',
        apply: (s) =>
          ['ls', 'wc'].reduce(
            (acc, n) => closeFd(n, 3)(closeFd(n, 4)(acc)),
            closeFd('shell', 4)(closeFd('shell', 3)(s)),
          ),
      },
      {
        key: 'shell.run',
        mark: 'exec',
        phase: 'transfer',
        // the shell now sleeps in waitpid() until its children exit
        apply: (s) =>
          withProc({ ...s, pipe: { ...s.pipe!, data: 'a.txt\nb.txt\nc.txt\n' } }, 'shell', (p) => ({
            ...p,
            note: 'blocked',
          })),
      },
      {
        key: 'shell.lsExit',
        mark: 'ls-exit',
        phase: 'eof',
        apply: (s) => ({
          // exit closes every descriptor of ls
          ...sync(withProc(s, 'ls', (p) => ({ ...p, note: 'exited', fds: {} }))),
        }),
      },
      {
        key: 'shell.wcEof',
        mark: 'eof',
        phase: 'eof',
        // wc prints 3 and exits (closing its read end); the shell's last waitpid() returns
        apply: (s) => ({
          ...sync(
            withProc(
              withProc({ ...s, pipe: { ...s.pipe!, data: '' } }, 'wc', (p) => ({
                ...p,
                note: 'exited',
                fds: {},
              })),
              'shell',
              (p) => ({ ...p, note: 'running' }),
            ),
          ),
          output: ['3'],
        }),
      },
    ],
  },
  fifo: {
    names: ['writer', 'reader'],
    // fifodemo.c forks the writer after mkfifo; the reader is the parent
    forked: ['writer'],
    steps: [
      {
        key: 'fifo.mkfifo',
        mark: 'mkfifo',
        phase: 'create',
        apply: (s) => ({ ...s, pipe: { data: '', readers: 0, writers: 0, named: true } }),
      },
      {
        key: 'fifo.openW',
        mark: ['fork', 'open'],
        // both opens share the FIFO through its name
        phase: 'inherit',
        // the parent forks the writer (a copy of its descriptors); its open() has not returned
        // yet, so it has no FIFO descriptor so far
        apply: (s) =>
          withProc(s, 'writer', (p) => ({
            ...p,
            note: 'blocked',
            fds: { ...s.procs.find((x) => x.name === 'reader')!.fds },
          })),
      },
      {
        key: 'fifo.openR',
        mark: 'open-r',
        phase: 'inherit',
        apply: (s) => ({
          ...withProc(
            withProc(s, 'reader', (p) => ({ ...p, fds: { ...p.fds, 3: 'fifo-r' } })),
            'writer',
            (p) => ({ ...p, note: 'running', fds: { ...p.fds, 3: 'fifo-w' } }),
          ),
          pipe: { ...s.pipe!, readers: 1, writers: 1 },
        }),
      },
      {
        key: 'fifo.write',
        mark: 'write',
        phase: 'transfer',
        apply: (s) => ({ ...s, pipe: { ...s.pipe!, data: 'hi there' } }),
      },
      {
        key: 'fifo.read',
        mark: 'read',
        phase: 'transfer',
        apply: (s) => ({
          ...withProc(s, 'reader', (p) => ({ ...p, note: 'got-data' })),
          pipe: { ...s.pipe!, data: '' },
          output: ['reader got: hi there'],
        }),
      },
      {
        key: 'fifo.close',
        mark: ['close-w', 'eof'],
        phase: 'eof',
        apply: (s) => ({
          ...withProc(
            // the writer has only run close(w): it still holds its terminal descriptors
            closeFd('writer', 3)(s),
            'reader',
            (p) => ({ ...p, note: 'got-eof' }),
          ),
        }),
      },
    ],
  },
  sigpipe: {
    names: ['parent', 'child'],
    // main() ignores SIGPIPE before anything else
    initMarks: ['sig-ign'],
    forked: ['child'],
    steps: [
      {
        key: 'basic.pipe',
        mark: 'pipe',
        phase: 'create',
        apply: (s) =>
          sync({
            ...withProc(s, 'parent', (p) => ({
              ...p,
              fds: { ...p.fds, 3: 'pipe-r', 4: 'pipe-w' },
            })),
            pipe: { data: '', readers: 1, writers: 1 },
          }),
      },
      {
        key: 'basic.fork',
        mark: 'fork',
        phase: 'inherit',
        apply: (s) =>
          sync(
            withProc(s, 'child', (p) => ({ ...p, note: 'running', fds: { ...s.procs[0]!.fds } })),
          ),
      },
      {
        key: 'basic.closeChildWrite',
        mark: 'close-child-write',
        phase: 'close',
        apply: closeFd('child', 4),
      },
      {
        key: 'basic.closeParentRead',
        mark: 'close-parent-read',
        phase: 'close',
        apply: closeFd('parent', 3),
      },
      {
        key: 'basic.write',
        mark: 'write',
        phase: 'transfer',
        apply: (s) => ({ ...s, pipe: { ...s.pipe!, data: 'hello' } }),
      },
      {
        key: 'basic.read',
        mark: 'read',
        phase: 'transfer',
        apply: (s) =>
          say(
            {
              ...withProc(s, 'child', (p) => ({ ...p, note: 'got-data' })),
              pipe: { ...s.pipe!, data: '' },
            },
            'child read: hello',
          ),
      },
      {
        key: 'sigpipe.childExit',
        mark: 'child-exit',
        phase: 'broken',
        // exit closes every descriptor of the child, including the last read end; the parent
        // is blocked in waitpid() until then (Fix16 L-U04-04)
        apply: (s) =>
          sync(
            withProc(
              withProc(s, 'child', (p) => ({ ...p, note: 'exited', fds: {} })),
              'parent',
              (p) => ({ ...p, note: 'blocked' }),
            ),
          ),
      },
      {
        key: 'sigpipe.epipe',
        mark: ['waitpid', 'epipe'],
        phase: 'broken',
        apply: (s) => say(setNote('parent', 'got-epipe')(s), 'write: Broken pipe'),
      },
    ],
  },
  nonblock: {
    names: ['process'],
    steps: [
      {
        key: 'nonblock.pipe',
        mark: 'pipe',
        phase: 'create',
        apply: (s) =>
          sync({
            ...withProc(s, 'process', (p) => ({
              ...p,
              fds: { ...p.fds, 3: 'pipe-r', 4: 'pipe-w' },
            })),
            pipe: { data: '', readers: 1, writers: 1, bytes: { used: 0, capacity: PIPE_CAPACITY } },
          }),
      },
      {
        key: 'nonblock.flag',
        mark: 'nonblock',
        phase: 'create',
        apply: (s) => withProc(s, 'process', (p) => ({ ...p, nonblock: [4] })),
      },
      { key: 'nonblock.fit', mark: ['w-fit', 'wrote'], phase: 'transfer', apply: tryWrite(61440) },
      {
        key: 'nonblock.partial',
        mark: ['w-partial', 'wrote'],
        phase: 'full',
        apply: tryWrite(8192),
      },
      { key: 'nonblock.eagain', mark: ['w-full', 'eagain'], phase: 'full', apply: tryWrite(100) },
      { key: 'nonblock.drain1', mark: 'drain1', phase: 'drain', apply: drain(2048) },
      {
        key: 'nonblock.atomic',
        mark: ['w-atomic', 'eagain'],
        phase: 'drain',
        apply: tryWrite(4096),
      },
      { key: 'nonblock.drain2', mark: 'drain2', phase: 'drain', apply: drain(2048) },
      { key: 'nonblock.whole', mark: ['w-whole', 'wrote'], phase: 'drain', apply: tryWrite(4096) },
    ],
  },
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const sc = SCRIPTS[scenario];
  let s = base(sc.names, sc.forked ?? []);
  const steps: Step<State, StringKey>[] = [
    {
      state: s,
      narration: { key: `init.${scenario}` as StringKey },
      marks: ['init', ...(sc.initMarks ?? [])],
    },
  ];
  for (const st of sc.steps) {
    s = { ...st.apply(s), phase: st.phase };
    steps.push({ state: s, narration: { key: st.key }, marks: [st.mark].flat() });
  }
  return steps;
}

/** EOF is delivered to a reader only when the pipe is empty AND no process holds a write end. */
export const readerSeesEof = (p: NonNullable<State['pipe']>) => p.data === '' && p.writers === 0;

/** What the next read() or write() on the pipe would do. */
export function pipeHint(pipe: NonNullable<State['pipe']>): StringKey {
  if (pipe.readers === 0 && pipe.writers > 0) return 'pipe.noReader';
  if (pipe.bytes && pipe.bytes.used >= pipe.bytes.capacity) return 'pipe.full';
  if (pipe.data !== '' || (pipe.bytes?.used ?? 0) > 0) return 'pipe.data';
  // no end open: a FIFO still waits to be opened; an anonymous pipe has been freed (Fix16 M-U04-02)
  if (pipe.readers === 0 && pipe.writers === 0) return pipe.named ? 'pipe.unopened' : 'pipe.freed';
  return readerSeesEof(pipe) ? 'pipe.eof' : 'pipe.wait';
}
