import { describe, expect, it } from 'vitest';
import { unusedMarks } from '@/lessons/_testMarks';
import { code } from './code';
import { PHASES, REGS, SCENARIOS, libcResult, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('system-call path', () => {
  it('follows x86-64 Linux: rax = 1 for write, args in rdi/rsi/rdx, result back in rax', () => {
    const t = simulate('ok');
    const regs = t.find((s) => s.narration.key === 'step.regs')!.state.regs;
    expect(regs).toMatchObject({ rax: '1', rdi: '1', rsi: '&buf', rdx: '3' });
    const back = t.find((s) => s.narration.key === 'step.sysret')!.state.regs;
    expect(back.rax).toBe('3');
    expect(Object.keys(back).every((k) => (REGS as string[]).includes(k))).toBe(true);
  });
  it('only rax changes on the way back: the argument registers are preserved, rcx/r11 stay clobbered', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const enter = t.findIndex((s) => s.narration.key === 'step.enter');
      const loaded = t.findIndex((s) => s.narration.key === 'step.regs');
      for (const s of t.slice(loaded)) {
        for (const r of ['rdi', 'rsi', 'rdx'] as const)
          expect(s.state.regs[r], `${sc} ${s.narration.key} ${r}`).toBe(t[loaded]!.state.regs[r]);
      }
      for (const s of t.slice(enter)) {
        expect(s.state.regs.rcx, `${sc} ${s.narration.key}`).toBe('user RIP');
        expect(s.state.regs.r11, `${sc} ${s.narration.key}`).toBe('RFLAGS');
      }
      // rcx/r11 are written by the syscall instruction, not before
      for (const s of t.slice(0, enter)) expect('rcx' in s.state.regs).toBe(false);
      expect(t.at(-1)!.state.regs.rax).toBe(sc === 'ok' ? '3' : '-9');
    }
  });
  it('the success path follows the code: main calls my_printf, which flushes through my_write', () => {
    const t = simulate('ok');
    const lines = code.code.split('\n');
    const line = (m: string) => code.marks[m]!.map((n) => lines[n - 1]!);
    expect(t[1]!.marks).toContain('main-ok');
    expect(t.at(-1)!.marks).toEqual(['main-ok']);
    expect(line('main-ok')[0]).toContain('my_printf(');
    expect(line('libc').some((l) => l.includes('my_write('))).toBe(true);
    // no other line of main() is highlighted on this path
    for (const s of t) expect(s.marks).not.toContain('main-err');
  });
  it('the mode flips to kernel at the trap and back at sysret, exactly twice', () => {
    for (const sc of SCENARIOS) {
      const m = simulate(sc).map((s) => s.state.kernel);
      expect(m.filter((x, i) => i > 0 && x !== m[i - 1])).toHaveLength(2);
      expect(m.at(-1)).toBe(false);
    }
  });
  it('Fix16 L-U02-01: sysret runs in kernel mode (as in dual-mode); the wrapper step is back in user mode', () => {
    for (const sc of SCENARIOS) {
      const t = simulate(sc);
      const k = t.findIndex((s) => s.narration.key === 'step.sysret');
      expect(t[k]!.state.kernel, sc).toBe(true);
      expect(t[k + 1]!.state.kernel, sc).toBe(false);
      expect(strings.en[t[k + 1]!.narration.key], sc).toMatch(/^Back in user mode/);
      expect(strings['zh-TW'][t[k + 1]!.narration.key], sc).toMatch(/^回到使用者模式/);
    }
    expect(strings.en['step.sysret']).toContain('still in ring 0');
    expect(strings['zh-TW']['step.sysret']).toContain('仍在 ring 0');
  });
  it('errors come back as -errno in rax and libc converts them to -1 + errno', () => {
    const e = simulate('error').at(-1)!.state;
    expect(e.result).toBe('-1');
    expect(e.errno).toBe(9);
    expect(simulate('ok').at(-1)!.state.errno).toBeNull();
    expect(libcResult(-9)).toEqual({ value: -1, errno: 9 });
    expect(libcResult(3)).toEqual({ value: 3, errno: null });
    expect(libcResult(0)).toEqual({ value: 0, errno: null });
    expect(libcResult(-4095)).toEqual({ value: -1, errno: 4095 });
    expect(libcResult(-4096)).toEqual({ value: -4096, errno: null }); // not an errno: e.g. a valid large pointer from mmap
  });
  it('phases advance monotonically', () => {
    for (const sc of SCENARIOS) {
      const idx = simulate(sc).map((s) => PHASES.indexOf(s.state.phase));
      expect([...idx].sort((a, b) => a - b)).toEqual(idx);
    }
  });
  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.id)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('every code mark is highlighted by some step (no dead or orphaned //@ tags)', () => {
    expect(
      unusedMarks(
        code,
        SCENARIOS.map((sc) => simulate(sc)),
      ),
    ).toEqual([]);
  });
});
