import { describe, expect, it } from 'vitest';
import { code } from './code';
import { FUNCS, SYSCALL_NS, cost, funcById, simulate } from './engine';
import { FUNC_LABELS, PRESETS } from './presets';
import { strings } from './strings';

describe('API vs system call', () => {
  it('the same API call can need zero, one or several system calls', () => {
    const n = (id: string) => funcById(id).syscalls.length;
    expect(n('abs')).toBe(0);
    expect(n('time')).toBe(0); // vDSO
    expect(n('malloc-small')).toBe(0);
    expect(n('free-small')).toBe(0);
    expect(n('printf-file')).toBe(1); // only the fstat; the write comes at flush
    expect(n('printf-tty-later')).toBe(1);
    expect(n('malloc-large')).toBe(1);
    expect(n('free-large')).toBe(1);
    expect(n('malloc-first')).toBe(2);
    expect(n('fread')).toBe(2);
  });
  it('large allocations use mmap, small ones use the brk heap or nothing; free of an mmap block is munmap', () => {
    expect(funcById('malloc-large').syscalls[0]).toMatch(/^mmap\(/);
    expect(funcById('malloc-first').syscalls.every((l) => l.startsWith('brk('))).toBe(true);
    expect(funcById('free-large').syscalls[0]).toMatch(/^munmap\(/);
    // the size passed to mmap is the request plus one page for the chunk header
    expect(funcById('malloc-large').syscalls[0]).toContain('1052672');
  });
  it('buffering turns many printf calls into one write', () => {
    expect(funcById('flush').syscalls[0]).toContain('18)');
    expect(funcById('printf-file').syscalls.some((l) => l.startsWith('write('))).toBe(false);
  });
  it('trace shows each syscall once, in order, and cost is user work + 200 ns per call', () => {
    for (const f of FUNCS) {
      const t = simulate(f.id);
      expect(t.at(-1)!.state.shown).toEqual(f.syscalls);
      expect(t.at(-1)!.state.ns).toBe(cost(f));
      expect(cost(f)).toBe(f.userNs + f.syscalls.length * SYSCALL_NS);
    }
    expect(simulate('nonexistent').at(-1)!.state.func).toBe(FUNCS[0]!.id); // unknown ids fall back safely
  });
  it('every function has strings and code marks; every preset names a function', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const f of FUNCS) {
      expect(keys.has(`fn.${f.id}.libc`), f.id).toBe(true);
      expect(keys.has(`fn.${f.id}.note`), f.id).toBe(true);
      expect(code.marks[f.mark], f.mark).toBeDefined();
      for (const step of simulate(f.id)) expect(keys.has(step.narration.key)).toBe(true);
    }
    for (const p of PRESETS)
      expect(
        FUNCS.some((f) => f.id === p.id),
        p.id,
      ).toBe(true);
    expect(PRESETS.length).toBeGreaterThanOrEqual(2);
    // Every variant has its own label, so the comparison table never shows two identical rows.
    for (const f of FUNCS) expect(FUNC_LABELS[f.id], f.id).toBeDefined();
    const labels = FUNCS.map((f) => FUNC_LABELS[f.id]!.en);
    expect(new Set(labels).size).toBe(labels.length);
  });
  it('the fflush case says what it assumes: stdout redirected to a file, after three printf calls', () => {
    const flush = funcById('flush')!;
    expect(flush.call).toMatch(/redirected to a file, after three printf/);
    expect(flush.syscalls).toEqual(['write(1, "hello\\nhello\\nhello\\n", 18) = 18']);
    expect(strings.en['fn.flush.libc']).toMatch(/redirected to a file/);
    expect(strings['zh-TW']['fn.flush.libc']).toMatch(/重導向到檔案/);
    // the program's own fflush line explains both cases
    const line = code.code.split('\n')[code.marks.flush![0]! - 1]!;
    expect(line).toMatch(/terminal.*file/);
  });
});

describe('api-vs-syscall Fix16 L-U02-04', () => {
  it('the first printf calls say where the heap would come from; malloc-first does not claim to be first in apidemo.c', () => {
    expect(funcById('malloc-first').call).toContain('before any stdio use');
    expect(funcById('malloc-first').call).not.toContain('first allocation in the program');
    for (const id of ['printf-tty', 'printf-file'] as const) {
      // the heap is assumed: no brk under printf
      expect(funcById(id).syscalls.some((l) => l.startsWith('brk('))).toBe(false);
      expect(strings.en[`fn.${id}.libc`]).toContain('the two brk calls of “First malloc”');
      expect(strings['zh-TW'][`fn.${id}.libc`]).toContain('「第一次 malloc」的兩次 brk');
    }
    expect(code.code).toContain('/* small: from the heap arena (printf already set it up) */');
  });
});
