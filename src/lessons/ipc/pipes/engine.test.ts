import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { CODE } from './code';
import {
  PIPE_BUF,
  PIPE_CAPACITY,
  SCENARIOS,
  nonblockingWrite,
  readerSeesEof,
  pipeHint,
  simulate,
} from './engine';
import { PRESETS } from './presets';
import quiz from './quiz';
import { strings } from './strings';

describe('pipes', () => {
  it('ls | wc -l: wc exits after printing 3, and the shell waits in waitpid() meanwhile', () => {
    const t = simulate('shell');
    const proc = (i: number, n: string) => t[i]!.state.procs.find((p) => p.name === n)!;
    const run = t.findIndex((s) => s.narration.key === 'shell.run');
    const last = t.length - 1;
    expect(t[last]!.narration.key).toBe('shell.wcEof');
    expect(proc(last, 'wc')).toMatchObject({ note: 'exited', fds: {} });
    expect(t[last]!.state.pipe).toMatchObject({ readers: 0, writers: 0 });
    expect(t[last]!.state.output).toEqual(['3']);
    for (let i = run; i < last; i++) expect(proc(i, 'shell').note, String(i)).toBe('blocked');
    expect(proc(last, 'shell').note).toBe('running');
  });

  it('fork copies the descriptor table: reader and writer counts double, then closing the unused ends brings them back to 1 and 1', () => {
    const t = simulate('basic');
    const forked = t.find((s) => s.narration.key === 'basic.fork')!.state.pipe!;
    expect(forked).toMatchObject({ readers: 2, writers: 2 });
    const closed = t.find((s) => s.narration.key === 'basic.closeChildWrite')!.state.pipe!;
    expect(closed).toMatchObject({ readers: 1, writers: 1 });
  });
  it('EOF appears only when the pipe is empty AND no write end is open', () => {
    expect(readerSeesEof({ data: '', readers: 1, writers: 0 })).toBe(true);
    expect(readerSeesEof({ data: '', readers: 1, writers: 1 })).toBe(false);
    expect(readerSeesEof({ data: 'x', readers: 1, writers: 0 })).toBe(false);
    const end = simulate('basic').at(-1)!.state;
    expect(end.procs[1]!.note).toBe('got-eof');
    expect(readerSeesEof(end.pipe!)).toBe(true);
  });
  it('a forgotten close of the inherited write end hangs the reader forever', () => {
    const end = simulate('leak').at(-1)!.state;
    expect(end.hung).toBe(true);
    expect(end.pipe!.writers).toBe(1);
    expect(end.procs[1]!.fds[4]).toBe('pipe-w');
    expect(end.procs[1]!.note).toBe('blocked');
  });
  it('the shell pipeline rewires stdout/stdin and ends with exactly one writer and one reader before ls exits', () => {
    const t = simulate('shell');
    const wired = t.find((s) => s.narration.key === 'shell.closeAll')!.state;
    expect(wired.pipe).toMatchObject({ readers: 1, writers: 1 });
    expect(wired.procs.find((p) => p.name === 'ls')!.fds[1]).toBe('pipe-w');
    expect(wired.procs.find((p) => p.name === 'wc')!.fds[0]).toBe('pipe-r');
    expect(wired.procs.find((p) => p.name === 'shell')!.fds[3]).toBeUndefined();
    const end = t.at(-1)!.state;
    expect(end.pipe!.writers).toBe(0);
    expect(end.output).toEqual(['3']);
    expect(end.hung).toBe(false);
  });
  it('a FIFO opened for writing blocks until a reader opens it; both unrelated processes then communicate', () => {
    const t = simulate('fifo');
    expect(t.find((s) => s.narration.key === 'fifo.openW')!.state.procs[0]!.note).toBe('blocked');
    expect(t.find((s) => s.narration.key === 'fifo.openR')!.state.procs[0]!.note).toBe('running');
    expect(t.at(-1)!.state.procs[1]!.note).toBe('got-eof');
  });
  it('reference counts always equal the number of open descriptors, and every step emits valid keys and marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const sc of SCENARIOS)
      for (const step of simulate(sc)) {
        const open = (suffix: string) =>
          step.state.procs.reduce(
            (n, p) => n + Object.values(p.fds).filter((x) => x.endsWith(suffix)).length,
            0,
          );
        if (step.state.pipe && sc !== 'fifo') {
          expect(step.state.pipe.readers).toBe(open('-r'));
          expect(step.state.pipe.writers).toBe(open('-w'));
        }
        expect(keys.has(step.narration.key), `${sc}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(CODE[sc].marks[m], `${sc}:${m}`).toBeDefined();
      }
    expect(PRESETS).toHaveLength(SCENARIOS.length);
  });
  it('writing with no read end raises SIGPIPE; ignored, write() fails with EPIPE (S-ipc-13)', () => {
    const t = simulate('sigpipe');
    const exit = t.find((s) => s.narration.key === 'sigpipe.childExit')!.state;
    expect(exit.pipe).toMatchObject({ readers: 0, writers: 1 });
    expect(pipeHint(exit.pipe!)).toBe('pipe.noReader');
    const end = t.at(-1)!;
    expect(end.narration.key).toBe('sigpipe.epipe');
    expect(end.state.procs[0]!.note).toBe('got-epipe');
    expect(end.state.output).toEqual(['child read: hello', 'write: Broken pipe']);
    expect(end.marks).toEqual(['waitpid', 'epipe']);
    // signal(SIGPIPE, SIG_IGN) runs first in main(): it lights on the opening step (Fix16 L-U04-06)
    expect(simulate('sigpipe')[0]!.marks).toEqual(['init', 'sig-ign']);
  });

  it('O_NONBLOCK: a partial write above PIPE_BUF, EAGAIN on a full pipe, all-or-nothing at or below PIPE_BUF (S-ipc-13)', () => {
    // POSIX write(2) rules for a non-blocking pipe
    expect(PIPE_CAPACITY).toBe(65536);
    expect(nonblockingWrite(61440, 8192)).toBe(4096);
    expect(nonblockingWrite(PIPE_CAPACITY, 100)).toBe(-1);
    expect(nonblockingWrite(PIPE_CAPACITY - 2048, PIPE_BUF)).toBe(-1);
    expect(nonblockingWrite(PIPE_CAPACITY - 2048, 2048)).toBe(2048);
    expect(nonblockingWrite(PIPE_CAPACITY - 4096, PIPE_BUF)).toBe(PIPE_BUF);
    // the scenario's output is what the C program prints on Linux 6.x (checked with gcc)
    const t = simulate('nonblock');
    expect(t.at(-1)!.state.output).toEqual([
      'write(61440) = 61440',
      'write(8192) = 4096',
      'write(100): EAGAIN',
      'write(4096): EAGAIN',
      'write(4096) = 4096',
    ]);
    const used = (key: string) => t.find((s) => s.narration.key === key)!.state.pipe!.bytes!.used;
    expect(used('nonblock.partial')).toBe(PIPE_CAPACITY);
    expect(used('nonblock.atomic')).toBe(PIPE_CAPACITY - 2048);
    expect(used('nonblock.whole')).toBe(PIPE_CAPACITY);
    for (const st of t) {
      const b = st.state.pipe?.bytes;
      if (b) expect(b.used).toBeGreaterThanOrEqual(0);
      if (b) expect(b.used).toBeLessThanOrEqual(b.capacity);
      const failed = st.state.output.length > 0 && st.state.output.at(-1)!.endsWith('EAGAIN');
      const marks = st.marks ?? [];
      const wrote = marks.includes('wrote') || marks.includes('eagain');
      if (wrote) expect(st.state.procs[0]!.note).toBe(failed ? 'got-eagain' : 'running');
    }
    expect(pipeHint(t.find((s) => s.narration.key === 'nonblock.eagain')!.state.pipe!)).toBe(
      'pipe.full',
    );
  });

  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    for (const sc of SCENARIOS) expect(unusedMarks(CODE[sc], [simulate(sc)]), sc).toEqual([]);
  });
});

describe('pipes Fix16', () => {
  it('M-U04-02: with every end closed an anonymous pipe is freed; a FIFO before its opens is unopened', () => {
    const shell = simulate('shell').at(-1)!.state.pipe!;
    expect([shell.readers, shell.writers]).toEqual([0, 0]);
    expect(pipeHint(shell)).toBe('pipe.freed');
    const fifo = simulate('fifo');
    for (const k of ['fifo.mkfifo', 'fifo.openW']) {
      const p = fifo.find((s) => s.narration.key === k)!.state.pipe!;
      expect(pipeHint(p), k).toBe('pipe.unopened');
    }
    for (const sc of SCENARIOS)
      for (const st of simulate(sc))
        if (st.state.pipe && pipeHint(st.state.pipe) === 'pipe.unopened')
          expect(st.state.pipe.named, sc).toBe(true);
    expect(strings['zh-TW']['pipe.freed']).toContain('核心已釋放');
  });
  it('L-U04-04: a parent in wait() / waitpid() is shown blocked', () => {
    const note = (sc: (typeof SCENARIOS)[number], k: string) =>
      simulate(sc)
        .find((s) => s.narration.key === k)!
        .state.procs.find((p) => p.name === 'parent')!.note;
    expect(note('basic', 'basic.closeParentWrite')).toBe('running');
    expect(note('basic', 'basic.eof')).toBe('blocked');
    expect(note('sigpipe', 'sigpipe.childExit')).toBe('blocked');
    expect(note('sigpipe', 'sigpipe.epipe')).toBe('got-epipe');
  });
  it('L-U04-05: the FIFO writer does not exist before the fork; it appears at openW', () => {
    const t = simulate('fifo');
    const writer = (i: number) => t[i]!.state.procs.find((p) => p.name === 'writer')!;
    const openW = t.findIndex((s) => s.narration.key === 'fifo.openW');
    for (let i = 0; i < openW; i++) expect(writer(i).note).toBe('notyet');
    expect(writer(openW)).toMatchObject({ note: 'blocked', fds: { 0: 'tty-in', 1: 'tty-out' } });
    expect(t[openW]!.marks).toEqual(['fork', 'open']);
    expect(CODE.fifo.marks.fork).toHaveLength(1);
  });
  it('S-U04-11: the non-blocking quiz question opens the nonblock scenario', () => {
    const q = quiz.find((x) => JSON.stringify(x.prompt).includes('O_NONBLOCK'))!;
    expect(q.tryIt).toEqual({ scenario: 'nonblock' });
    expect(SCENARIOS).toContain('nonblock');
  });
});
