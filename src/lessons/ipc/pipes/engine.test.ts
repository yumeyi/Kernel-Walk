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
    expect(end.marks).toEqual(expect.arrayContaining(['epipe', 'sig-ign']));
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
