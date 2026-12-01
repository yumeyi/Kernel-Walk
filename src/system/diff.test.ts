import { describe, expect, it } from 'vitest';
import { diffStates } from './diff';
import { buildSystemTrace } from './engine';
import { formatBytes, formatElapsed, formatNs } from './format';
import { lockContention } from './scenarios/lockContention';
import { memoryAccess } from './scenarios/memoryAccess';
import { SCENARIOS } from './scenarios';
import { readFile } from './scenarios/readFile';
import { runProgram } from './scenarios/runProgram';
import { timer } from './scenarios/timer';
import { vmVsContainer } from './scenarios/vmVsContainer';

describe('diffStates', () => {
  it('reports the mode switch and syscall number when P1 traps into the kernel', () => {
    const t = buildSystemTrace(readFile, { cores: 1, variant: 'miss' });
    const d = diffStates(t[0]!.state, t[1]!.state);
    expect(d.slice(0, 2)).toEqual([
      { comp: 'cpu0', field: 'mode', from: { key: 'mode.user' }, to: { key: 'mode.kernel' } },
      { comp: 'cpu0', field: 'running', from: { key: 'run.p1' }, to: { key: 'run.p1k' } },
    ]);
    expect(d).toContainEqual({
      comp: 'cpu0',
      field: 'rax',
      from: { raw: '0x3' },
      to: { raw: '0x0 (SYS_read)' },
    });
    // the switch to the kernel stack is listed too
    expect(d.map((c) => c.field)).toContain('rsp');
  });

  it('reports process creation, state changes and cell contents', () => {
    const t = buildSystemTrace(runProgram, { cores: 1, variant: 'shell' });
    const created = diffStates(t[1]!.state, t[2]!.state);
    expect(created).toContainEqual({
      comp: 'p2',
      field: 'status',
      from: null,
      to: { key: 'status.new' },
    });
    expect(created.some((c) => c.comp === 'ram.pc' && c.field === 'content')).toBe(true);
  });

  it('reports register, cache line, vruntime, queue, and PTE updates', () => {
    const tMem = buildSystemTrace(memoryAccess, { cores: 1, variant: 'tlbHit' });
    expect(diffStates(tMem[1]!.state, tMem[2]!.state)).toContainEqual({
      comp: 'cpu0',
      field: 'rax',
      from: { raw: '0x0' },
      to: { raw: '0x2a (42)' },
    });

    const tLock = buildSystemTrace(lockContention, { cores: 2, variant: 'futex' });
    const lockDiff = diffStates(tLock[0]!.state, tLock[1]!.state);
    expect(lockDiff.some((c) => c.comp === 'cpu0.cache' && c.field === 'cache')).toBe(true);
    expect(lockDiff.some((c) => c.comp === 'cpu1.cache' && c.field === 'cache')).toBe(true);

    const tTimer = buildSystemTrace(timer, { cores: 1, variant: 'switch' });
    expect(diffStates(tTimer[2]!.state, tTimer[3]!.state)).toContainEqual({
      comp: 'p1',
      field: 'vruntime',
      from: { raw: '812.0 ms' },
      to: { raw: '816.0 ms' },
    });

    const tRf = buildSystemTrace(readFile, { cores: 1, variant: 'miss' });
    expect(diffStates(tRf[8]!.state, tRf[9]!.state).some((c) => c.comp === 'disk')).toBe(true);

    const tVm = buildSystemTrace(vmVsContainer, { cores: 1, variant: 'vm' });
    expect(diffStates(tVm[0]!.state, tVm[1]!.state)).toContainEqual({
      comp: 'ram',
      field: 'pte',
      from: null,
      to: { raw: '0xffff888004a3c000 (guest VA) → 0x4a3c (P=1, RW, D)' },
    });
  });

  it('ignores a register whose annotation changes but whose value does not', () => {
    const t = buildSystemTrace(memoryAccess, { cores: 1, variant: 'fault' });
    const cr2 = t.map((s) => s.state.regs[0]!.cr2);
    const i = cr2.findIndex(
      (v, k) => k > 0 && v !== cr2[k - 1]! && v.startsWith(cr2[k - 1]!.split(' ')[0]!),
    );
    expect(i).toBeGreaterThan(0);
    expect(diffStates(t[i - 1]!.state, t[i]!.state).some((c) => c.field === 'cr2')).toBe(false);
  });

  it('keeps a cache line note apart from its address', () => {
    const t = buildSystemTrace(memoryAccess, { cores: 1, variant: 'tlbMiss' });
    const all = t.flatMap((s, i) => (i > 0 ? diffStates(t[i - 1]!.state, s.state) : []));
    expect(all).toContainEqual(
      expect.objectContaining({ field: 'cache', to: { raw: 'E 0x2a5000', note: 'counters line' } }),
    );
  });

  it('is empty when nothing changed, and falls back to RIP when only the instruction pointer moved', () => {
    const t = buildSystemTrace(readFile, { cores: 1, variant: 'miss' });
    expect(diffStates(t[3]!.state, t[3]!.state)).toEqual([]);
    // Only the instruction pointer moves: RIP is listed so the step does not look empty.
    const a = t[1]!.state;
    const b = {
      ...a,
      regs: a.regs.map((r, i) => (i === 0 ? { ...r, rip: '0xffffffff81000000' } : r)),
    };
    expect(diffStates(a, b)).toEqual([
      {
        comp: 'cpu0',
        field: 'rip',
        from: { raw: a.regs[0]!.rip },
        to: { raw: '0xffffffff81000000' },
      },
    ]);
  });
});

describe('format', () => {
  it('formats durations and sizes with sufficient precision', () => {
    expect(formatNs(0.3)).toBe('0.3 ns');
    expect(formatNs(150)).toBe('150 ns');
    expect(formatNs(1500)).toBe('1.5 µs');
    expect(formatNs(1950)).toBe('1.95 µs');
    expect(formatNs(2550)).toBe('2.55 µs');
    expect(formatNs(60_000)).toBe('60 µs');
    expect(formatNs(4_000_000)).toBe('4 ms');
    expect(formatNs(3e9)).toBe('3 s');
    expect(formatElapsed(150)).toBe('150 ns');
    expect(formatElapsed(30_850)).toBe('30.85 µs');
    expect(formatElapsed(30_950)).toBe('30.95 µs');
    expect(formatElapsed(4_000_000)).toBe('4 ms');
    expect(formatElapsed(4_000_100)).toBe('4.0001 ms');
    expect(formatElapsed(4_002_900)).toBe('4.0029 ms');
    expect(formatElapsed(5.7e9)).toBe('5.7 s');
    expect(formatBytes(3)).toBe('3 B');
    expect(formatBytes(4096)).toBe('4 KiB');
    expect(formatBytes(60_000_000)).toBe('57.2 MiB');
  });
});

// Fix4 L-system-in-motion-05: a new process's first run listed "CPU: on CPU 0 → on CPU 1",
// although no CPU had been shown for it.
describe('diffStates for a process being created', () => {
  it('lists no earlier CPU for a process that was new', () => {
    let seen = 0;
    for (const cores of [1, 2] as const)
      for (const variant of runProgram.variants) {
        const t = buildSystemTrace(runProgram, { cores, variant });
        for (let i = 1; i < t.length; i++) {
          const b = t[i - 1]!.state;
          for (const c of diffStates(b, t[i]!.state))
            if (c.field === 'cpu' && b.procs[c.comp as 'p1']?.status === 'new') {
              expect(c.from).toBeNull();
              seen++;
            }
        }
      }
    expect(seen).toBeGreaterThan(0);
  });

  // Fix4 S-system-in-motion-12: read-file's DMA step moved 4 KiB into the page cache yet listed
  // "no changes" — the frame kept showing "loading…". A step that moves data must show where it went.
  it('every step that moves data lists at least one change', () => {
    let seen = 0;
    for (const sc of SCENARIOS)
      for (const variant of sc.variants)
        for (const cores of [1, 2] as const) {
          const t = buildSystemTrace(sc, { cores, variant });
          t.forEach((s, i) => {
            if (i === 0 || s.state.message?.kind !== 'data') return;
            seen++;
            const d = diffStates(t[i - 1]!.state, s.state);
            expect(
              d.length,
              `${sc.id}/${variant}/${cores} step ${i} ${s.narration.key}`,
            ).toBeGreaterThan(0);
          });
        }
    expect(seen).toBeGreaterThan(0);
    const miss = buildSystemTrace(readFile, { cores: 1, variant: 'miss' });
    const dma = miss.findIndex((s) => s.narration.key === 'rf.dma.1');
    expect(diffStates(miss[dma - 1]!.state, miss[dma]!.state)).toContainEqual(
      expect.objectContaining({ comp: 'ram.pc', field: 'content', to: { key: 'page.filled' } }),
    );
  });
});
