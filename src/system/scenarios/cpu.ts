import type { CodeRef, PtRegs, Regs } from '../engine';

/** Shared, illustrative CPU state: register values, symbol addresses and common code views. */

export const IF_ON = '0x246 [IF ZF PF]';
export const IF_OFF = '0x046 [ZF PF]';
/** RFLAGS a new program starts with after execve(): start_thread() sets only IF. */
export const IF_START = '0x202 [IF]';

/** Stable fake address for a symbol, so the same function always shows the same address. */
function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
}
const hex = (n: bigint) => `0x${n.toString(16)}`;

/** Kernel text address, e.g. ksym('vfs_read', 42) → `0xffffffff8143a2fa <vfs_read+42>`. */
/**
 * Offset of `call do_syscall_64` in entry_SYSCALL_64: a system-call step shows the CPU there, after
 * the prologue has switched to the kernel stack and pushed pt_regs (RSP = kstack(pid, 0)). At +0 the
 * RSP would still be the user's (SYSCALL does not switch stacks) (Fix10 L-read-file-01).
 */
export const SYSCALL_CALL = 112;
export function ksym(name: string, off = 0): string {
  const base = 0xffffffff81000000n + BigInt((hash(name) % 0xb00000) & ~0xf);
  return `${hex(base + BigInt(off))} <${name}+${off}>`;
}
/**
 * Function offsets that replace the hashed one where two names used in one binary would collide
 * (a guard test in engine.test.ts checks that no two functions share a start address).
 */
const USER_OFFSET: Readonly<Record<string, number>> = {
  epoll_wait: 0x1b7f0, // hashes to the same offset as write
};
/** User text address inside a program or library mapped at `base`. */
export function usym(base: bigint, name: string, off = 0): string {
  const at = USER_OFFSET[name] ?? (hash(name) % 0x20000) & ~0xf;
  return `${hex(base + BigInt(at) + BigInt(off))} <${name}+${off}>`;
}
export const LIBC = 0x7f1c2a800000n;

/** Kernel stack pointer of a task (one 16 KiB stack per task in the vmalloc area). */
export const kstack = (pid: number, depth = 0) =>
  hex(0xffffc90000000000n + BigInt(pid) * 0x4000n + 0x3f58n - BigInt(depth * 0x40));
/** Per-CPU interrupt stack. */
export const irqStack = (cpu: number) => hex(0xffffc90000003f88n + BigInt(cpu) * 0x8000n);

export const OFF: Regs = {
  rip: '—',
  rsp: '—',
  rax: '—',
  rdi: '—',
  rsi: '—',
  rdx: '—',
  rflags: '—',
  cr2: '—',
};

export const IDLE_REGS: Regs = {
  rip: ksym('default_idle', 16),
  rsp: '0xffffffff82a03ea8',
  rax: '0x0',
  rdi: '0x0',
  rsi: '0x0',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
/**
 * IDLE_REGS for a CPU that switches to idle mid-scenario: CR2 is not saved or restored with a task,
 * so it keeps the last faulting address (see memoryAccess.ts).
 */
export const IDLE_SWITCH: Omit<Regs, 'cr2'> = (({ cr2: _, ...rest }) => rest)(IDLE_REGS);
/**
 * CPU 1's idle task has its own kernel stack (fork_idle() allocates it in the vmalloc area);
 * 0xffffffff82a03ea8 is CPU 0's, the init_task stack (Fix10 U14).
 */
export const IDLE_REGS_1: Regs = { ...IDLE_REGS, rsp: '0xffffc9000008be98' };
export const IDLE_SWITCH_1: Omit<Regs, 'cr2'> = (({ cr2: _, ...rest }) => rest)(IDLE_REGS_1);
export const IDLE_CODE: CodeRef[] = [{ listing: 'idle', marks: ['hlt'] }];
export const IDLE_STACK = ['default_idle', 'do_idle', 'cpu_startup_entry'];

/** P2, the editor, busy in user mode. */
export const EDITOR_REGS: Regs = {
  rip: usym(0x5612a07c0000n, 'redraw_screen', 64),
  rsp: '0x7ffc13b2e9d0',
  rax: '0x1',
  rdi: '0x5612a1d3e2a0',
  rsi: '0x0',
  rdx: '0x50',
  rflags: IF_ON,
  cr2: '0x0',
};
export const EDITOR_CODE: CodeRef[] = [{ listing: 'editor', marks: ['loop'] }];
export const EDITOR_STACK = ['redraw_screen', 'main_loop', 'main'];
/** The editor's user state while it waits in a ready queue (it was preempted at EDITOR_REGS). */
export const EDITOR_SAVED: PtRegs = { rip: EDITOR_REGS.rip, rsp: EDITOR_REGS.rsp, rflags: IF_ON };

/**
 * User state saved by the `syscall` instruction: RIP is the instruction after `syscall` (where
 * the task resumes), RSP the user stack pointer at that point.
 */
/** Saved user state; `rflags` is `IF_START` for a program that has not run yet (after execve()). */
export const userSaved = (rip: string, rsp: string, rflags = IF_ON): PtRegs => ({
  rip,
  rsp,
  rflags,
});

/**
 * Stack pointer inside an interrupt handler on `cpu`. Since Linux 5.12 (`call_on_irqstack_cond()`
 * in arch/x86/include/asm/irq_stack.h) an interrupt that arrives in user mode stays on the
 * interrupted task's kernel stack, which is empty then; only one that interrupts the kernel (the
 * idle task, for example) switches to the per-CPU IRQ stack. `userPid`: the task interrupted in
 * user mode, if any.
 */
export const irqRsp = (cpu: number, userPid?: number): string =>
  userPid === undefined ? irqStack(cpu) : kstack(userPid, 1);

/** A kernel interrupt handler running on `cpu` (IF is clear inside hard-IRQ handlers). */
export const inIrq = (cpu: number, handler: string, off = 0, userPid?: number): Partial<Regs> => ({
  rip: ksym(handler, off),
  rsp: irqRsp(cpu, userPid),
  rflags: IF_OFF,
});
