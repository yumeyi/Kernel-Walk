import { KERNEL_FRAMES, notPresent, pte, vm } from './memory';
import { NOBODY, fds } from './pcb';
import {
  IDLE_CODE,
  IDLE_REGS,
  IDLE_SWITCH_1,
  IDLE_REGS_1,
  IDLE_STACK,
  IF_OFF,
  IF_ON,
  LIBC,
  kstack,
  ksym,
  userSaved,
  usym,
  IF_START,
  SYSCALL_CALL,
} from './cpu';
import { viaBus, type CompId } from '../components';
import type { Frame, Scenario, ScenarioEvent, VmRegion } from '../engine';

export type RunProgramVariant = 'shell';

/**
 * bash's regions. After fork() (`'cow'`) only the writable regions are copy-on-write; the read-only
 * code is simply shared, since nobody may write to it.
 */
const bashVm = (resident: VmRegion['resident']): VmRegion[] => {
  const code = resident === 'cow' ? 'shared' : resident;
  return [
    vm('0x55b4c6e00000', '0x55b4c6f2b000', 'r-x', '/usr/bin/bash', code),
    vm('0x55b4c8a10000', '0x55b4c8b52000', 'rw-', '[heap]', resident),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6', code),
    vm('0x7ffcb1dee000', '0x7ffcb1e0f000', 'rw-', '[stack]', resident),
  ];
};
const helloVm = (text: VmRegion['resident'], rodata: VmRegion['resident'] = 'no'): VmRegion[] => [
  vm('0x400000', '0x401000', 'r--', 'hello (ELF header)', 'no'),
  vm('0x401000', '0x498000', 'r-x', 'hello .text', text),
  vm('0x498000', '0x4c5000', 'r--', 'hello .rodata', rodata),
  vm('0x4c5000', '0x4cb000', 'rw-', 'hello .data .bss', 'no'),
  vm('0x7ffd3c16f000', '0x7ffd3c190000', 'rw-', '[stack]'),
];
const BASH = {
  pid: 2790,
  ppid: 2701,
  cr3: '0x10b77000',
  fds: fds('/dev/tty1'),
  vm: bashVm('yes'),
};
const BASE_FRAMES: Frame[] = [
  KERNEL_FRAMES,
  { pfn: '0x10b77', use: 'frame.pt', params: { p: 'P1 bash' }, tone: 'muted' },
];
const TEXT_PAGE: Frame = {
  pfn: '0x1b7c4',
  use: 'frame.pageCache',
  params: { f: 'hello .text' },
  tone: 'muted',
};
const RODATA_PAGE: Frame = {
  pfn: '0x1b7c5',
  use: 'frame.pageCache',
  params: { f: 'hello .rodata' },
  tone: 'ok',
};
const BASH_TLB = { vpn: '0x55b4c6e04', pfn: '0x0a11f', pcid: 4, what: 'bash .text' };
const CHILD_PID = 2831;
const BASH_BIN = 0x55b4c6e00000n;
const BASH_RSP = '0x7ffcb1e0c2b0';
const SYS = ['do_syscall_64', 'entry_SYSCALL_64'];
const k = (pid: number, fn: string, off: number, depth: number) => ({
  rip: ksym(fn, off),
  rsp: kstack(pid, depth),
  rflags: IF_ON,
});
/** The child right after fork() returned 0 in it: same user addresses as the parent. */
const CHILD_USER = {
  rip: usym(LIBC, '_Fork', 40),
  rsp: BASH_RSP,
  rax: '0x0 (fork returns 0)',
  rdi: '0x0',
  rsi: '0x0',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
const BASH_BACK = {
  rip: usym(LIBC, 'wait4', 20),
  rsp: '0x7ffcb1e0c2a8',
  rax: '0xb0f (child 2831 exited)',
  rdi: '0xb0f',
  rsi: '0x7ffcb1e0c2cc (&status = 0)',
  rdx: '0x0',
  rflags: IF_ON, // restored from the pt_regs bash saved when it entered wait4()
};
/** Where fork() returns, in the parent and in the child alike. */
const FORK_RET = userSaved(CHILD_USER.rip, CHILD_USER.rsp);
const BACK_STACK = ['wait4', 'waitchld', 'wait_for', 'execute_command_internal', 'main'];
const HELLO_START = {
  rip: '0x401000 <_start+0>',
  rsp: '0x7ffd3c18e6f0',
  rax: '0x0',
  rdi: '0x0',
  rsi: '0x0',
  rdx: '0x0',
  rflags: IF_START, // start_thread() after execve() sets only IF
};

/**
 * bash runs `./hello`: fork (copy-on-write), waitpid, execve (ELF mapped, not loaded), the first
 * instruction page-faults in from the page cache, write to the console, exit, SIGCHLD, reap.
 * Dual core: the scheduler puts the child on the idle CPU 1.
 */
export const runProgram: Scenario<RunProgramVariant> = {
  id: 'run-program',
  title: 'scenario.run-program',
  variants: ['shell'],
  variantLabel: () => 'variant.shell',
  observe: [
    {
      cmd: "strace -f -e trace=clone,clone3,execve,wait4,exit_group bash -c './hello; true'",
      desc: 'obs.rp.0',
    },
    { cmd: 'readelf -l hello', desc: 'obs.rp.1' },
    { cmd: 'perf stat -e page-faults,context-switches ./hello', desc: 'obs.rp.2' },
    { cmd: 'cat /proc/self/maps', desc: 'obs.rp.3' },
  ],
  initial: ({ cores }) => ({
    cores,
    cpus:
      cores === 1
        ? [{ mode: 'user', running: 'run.p1' }]
        : [
            { mode: 'user', running: 'run.p1' },
            { mode: 'idle', running: 'run.idle' },
          ],
    procs: {
      p1: { status: 'running', cpu: 0, label: 'prog.bash', ...BASH },
      p2: {
        status: 'absent',
        cpu: 0,
        label: 'prog.child',
        pid: 2831,
        ppid: 2790,
        cr3: '0x11c40000',
        fds: BASH.fds,
        vm: bashVm('cow'),
      },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    regs: [
      {
        rip: usym(BASH_BIN, 'execute_disk_command', 212),
        rsp: BASH_RSP,
        rax: '0x0',
        rdi: '0x0',
        rsi: '0x0',
        rdx: '0x0',
        rflags: IF_ON,
        cr2: '0x0',
      },
      ...(cores === 2 ? [IDLE_REGS_1] : []),
    ],
    code: [[{ listing: 'bashC', marks: ['fork'] }], ...(cores === 2 ? [IDLE_CODE] : [])],
    stack: [
      ['execute_disk_command', 'execute_command_internal', 'main'],
      ...(cores === 2 ? [IDLE_STACK] : []),
    ],
    frames: [
      ...BASE_FRAMES,
      {
        pfn: '0x0a11f…',
        use: 'frame.anon',
        params: { p: 'P1', what: 'bash pages' },
        tone: 'muted',
      },
      TEXT_PAGE,
    ],
    tlb: cores === 1 ? [[BASH_TLB]] : [[BASH_TLB], []],
    labels: {
      blk: 'lbl.proc',
      driver: 'lbl.console',
      isr: 'lbl.fault',
      'ram.kernel': 'lbl.ram.pcb',
      'ram.pc': 'lbl.ram.shared',
      'ram.buf': 'lbl.ram.code',
    },
    cells: {
      'ram.kernel': { text: 'rp.cell.pcb1', tone: 'muted' },
      'ram.pc': { text: 'rp.cell.bash', tone: 'muted' },
      'ram.buf': { text: 'rp.cell.inCache', tone: 'muted' },
      display: { text: 'cell.text', params: { s: '$ ./hello' }, tone: 'muted' },
    },
  }),
  script: ({ cores }) => {
    const single = cores === 1;
    const c: CompId = single ? 'cpu0' : 'cpu1';
    const ci = single ? 0 : 1;
    const ev: ScenarioEvent[] = [];
    ev.push({
      narration: single ? 'rp.start.1' : 'rp.start.2',
      ns: 0,
      lessons: ['process-states', 'process-lifecycle'],
      active: ['p1', 'cpu0'],
    });
    ev.push({
      narration: 'rp.fork',
      regs: {
        0: {
          rip: ksym('entry_SYSCALL_64', SYSCALL_CALL),
          rsp: kstack(BASH.pid),
          rax: '0x38 (SYS_clone)',
          rflags: IF_OFF,
        },
      },
      code: {
        0: [
          { listing: 'bashC', marks: ['fork'] },
          { listing: 'syscallEntry', marks: ['entry'] },
        ],
      },
      stack: { 0: ['entry_SYSCALL_64'] },
      ns: 100,
      lessons: ['system-call-path', 'process-lifecycle'],
      message: { path: ['p1', 'syscall'], label: 'fork()', kind: 'control' },
      cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
      // SYSCALL saved the address after itself, inside glibc's _Fork().
      ptRegs: { p1: FORK_RET },
    });
    ev.push({
      narration: 'rp.copy',
      frames: [
        ...BASE_FRAMES,
        { pfn: '0x11c40', use: 'frame.pt', params: { p: 'P2' }, tone: 'ok' },
        { pfn: '0x0a11f…', use: 'frame.cow', tone: 'accent' },
        TEXT_PAGE,
      ],
      regs: { 0: k(BASH.pid, 'copy_process', 600, 4) },
      code: { 0: [{ listing: 'procKernel', marks: ['copy'] }] },
      stack: { 0: ['copy_process', 'kernel_clone', '__do_sys_clone', ...SYS] },
      ns: 50_000,
      lessons: ['process-lifecycle', 'copy-on-write', 'context-switch'],
      message: { path: ['syscall', 'blk'], label: 'copy_process()', kind: 'control' },
      procs: { p2: { status: 'new' }, p1: { vm: bashVm('cow') } },
      // The child's kernel stack gets a copy of the parent's saved user state (with RAX = 0).
      ptRegs: { p2: FORK_RET },
      cells: {
        'ram.kernel': { text: 'rp.cell.pcb2', tone: 'ok' },
        'ram.pc': { text: 'cell.cow', tone: 'accent' },
      },
      active: ['ram.kernel', 'ram.pc'],
    });
    ev.push({
      narration: single ? 'rp.enqueue.1' : 'rp.enqueue.2',
      // waking the halted CPU 1 takes an inter-processor interrupt (Fix10 U14)
      counts: single ? undefined : { interrupt: 1 },
      regs: single
        ? { 0: { ...k(BASH.pid, 'wake_up_new_task', 90, 3), rax: '0xb0f (child PID 2831)' } }
        : {
            0: { ...k(BASH.pid, 'wake_up_new_task', 90, 3), rax: '0xb0f (child PID 2831)' },
            1: CHILD_USER,
          },
      code: single
        ? { 0: [{ listing: 'procKernel', marks: ['wake'] }] }
        : {
            0: [{ listing: 'procKernel', marks: ['wake'] }],
            1: [{ listing: 'bashC', marks: ['fork'] }],
          },
      stack: single
        ? { 0: ['wake_up_new_task', 'kernel_clone', '__do_sys_clone', ...SYS] }
        : {
            0: ['wake_up_new_task', 'kernel_clone', '__do_sys_clone', ...SYS],
            1: ['_Fork', 'execute_disk_command', 'main'],
          },
      ns: 2_000,
      lessons: single
        ? ['scheduling-queues', 'process-lifecycle']
        : ['multiprocessor-scheduling', 'scheduling-queues'],
      message: { path: ['blk', 'sched'], label: 'wake_up_new_task()', kind: 'control' },
      procs: { p2: single ? { status: 'ready' } : { status: 'running', cpu: 1 } },
      cpus: single ? undefined : { 1: { mode: 'user', running: 'run.p2' } },
    });
    ev.push({
      narration: 'rp.wait',
      regs: {
        0: { ...k(BASH.pid, 'do_wait', 120, 3), rax: '0x3d (SYS_wait4)', rdi: '0xb0f (pid)' },
      },
      code: { 0: [{ listing: 'bashC', marks: ['wait'] }] },
      stack: { 0: ['do_wait', 'kernel_wait4', '__do_sys_wait4', ...SYS] },
      ns: 500,
      lessons: ['process-states', 'process-lifecycle'],
      message: { path: ['p1', 'syscall'], label: 'waitpid(pid)', kind: 'control' },
      procs: { p1: { status: 'waiting', waitOn: 'wait.child' } },
      // fork() returned in bash, which then entered the kernel again from glibc's wait4().
      ptRegs: { p1: userSaved(BASH_BACK.rip, BASH_BACK.rsp) },
      cpus: { 0: { mode: 'kernel', running: 'run.sched' } },
    });
    if (single) {
      ev.push({
        narration: 'rp.switch',
        regs: { 0: CHILD_USER },
        code: { 0: [{ listing: 'bashC', marks: ['fork'] }] },
        stack: { 0: ['_Fork', 'execute_disk_command', 'main'] },
        ns: 1_500,
        lessons: ['context-switch', 'scheduling-basics'],
        message: { path: ['sched', 'p2'], label: 'switch_to(child)', kind: 'control' },
        procs: { p2: { status: 'running' } },
        cpus: { 0: { mode: 'user', running: 'run.p2' } },
      });
    } else {
      ev.push({
        narration: 'rp.idle',
        regs: { 0: IDLE_REGS },
        code: { 0: IDLE_CODE },
        stack: { 0: IDLE_STACK },
        ns: 500,
        lessons: ['multiprocessor-scheduling'],
        cpus: { 0: { mode: 'idle', running: 'run.idle' } },
        active: ['cpu0', 'cpu1'],
      });
    }
    ev.push({
      narration: 'rp.exec',
      regs: {
        [ci]: {
          ...k(CHILD_PID, 'do_open_execat', 30, 5),
          rax: '0x3b (SYS_execve)',
          rdi: '0x55b4c8a2a2c0 ("./hello")',
        },
      },
      code: {
        [ci]: [
          { listing: 'bashC', marks: ['exec'] },
          { listing: 'procKernel', marks: ['open'] },
        ],
      },
      stack: { [ci]: ['do_open_execat', 'do_execveat_common', '__x64_sys_execve', ...SYS] },
      ns: 5_000,
      lessons: ['process-lifecycle', 'file-permissions', 'fs-open-read-path'],
      message: { path: ['p2', 'syscall', 'vfs'], label: 'execve("./hello")', kind: 'control' },
      ptRegs: { p2: userSaved(usym(LIBC, 'execve', 11), '0x7ffcb1e0c288') },
      cpus: { [ci]: { mode: 'kernel', running: 'run.p2k' } },
    });
    ev.push({
      narration: 'rp.load',
      frames: [
        ...BASE_FRAMES,
        { pfn: '0x11d02', use: 'frame.pt', params: { p: 'P2 hello' }, tone: 'ok' },
        {
          pfn: '0x0a11f…',
          use: 'frame.anon',
          params: { p: 'P1', what: 'bash pages' },
          tone: 'muted',
        },
        TEXT_PAGE,
      ],
      regs: { [ci]: k(CHILD_PID, 'load_elf_binary', 900, 6) },
      code: { [ci]: [{ listing: 'procKernel', marks: ['load'] }] },
      stack: {
        [ci]: ['load_elf_binary', 'bprm_execve', 'do_execveat_common', '__x64_sys_execve', ...SYS],
      },
      ns: 60_000,
      lessons: ['process-memory-layout', 'linking-loading', 'demand-paging'],
      message: { path: ['vfs', 'blk'], label: 'load_elf_binary()', kind: 'control' },
      // bash's pages are no longer shared: they stay write-protected until bash writes, and the
      // fault handler then just makes its own page writable again instead of copying it.
      procs: {
        p1: { vm: bashVm('yes') },
        p2: { label: 'prog.hello', cr3: '0x11d02000', vm: helloVm('no') },
      },
      // start_thread(): the saved user state now belongs to the new image — return to _start on a
      // fresh stack, not to bash's execve() call site.
      ptRegs: { p2: { rip: HELLO_START.rip, rsp: HELLO_START.rsp, rflags: HELLO_START.rflags } },
      cells: { 'ram.pc': { text: 'rp.cell.bashOnly', tone: 'muted' } },
      active: ['ram.pc'],
    });
    // execve() returns: start_thread() rewrote the saved user state, so the kernel goes back to
    // user mode at _start. Shown on its own so the fault below starts from user mode.
    ev.push({
      narration: 'rp.entry',
      regs: { [ci]: HELLO_START },
      code: { [ci]: [{ listing: 'helloAsm', marks: ['entry'] }] },
      stack: { [ci]: ['_start'] },
      ns: 200,
      lessons: ['dual-mode', 'process-memory-layout'],
      message: { path: ['syscall', 'p2'], label: 'iretq → _start', kind: 'control' },
      cpus: { [ci]: { mode: 'user', running: 'run.p2' } },
    });
    ev.push({
      narration: 'rp.fault',
      pte: notPresent('0x401000', '0x0000000000000000 (not present)'),
      regs: {
        [ci]: {
          rip: ksym('exc_page_fault'),
          rsp: kstack(CHILD_PID),
          rax: '0x0',
          rdi: '0x0',
          rsi: '0x0',
          rdx: '0x0',
          rflags: IF_OFF,
          cr2: '0x401000 (_start)',
        },
      },
      code: {
        [ci]: [
          { listing: 'helloAsm', marks: ['entry'] },
          { listing: 'mmu', marks: ['walk', 'check', 'fault'] },
        ],
      },
      stack: { [ci]: ['exc_page_fault', 'asm_exc_page_fault'] },
      ns: 500,
      counts: { exception: 1, tlbMiss: 1 },
      lessons: ['demand-paging', 'interrupts'],
      message: { path: [c, 'isr'], label: '#PF (instruction fetch)', kind: 'interrupt' },
      cpus: { [ci]: { mode: 'kernel', running: 'run.fault' } },
      active: [`${c}.tlb` as CompId],
    });
    ev.push({
      narration: 'rp.map',
      // the retried fetch walks the page table again (see counting.ts: fault retry)
      counts: { tlbMiss: 1 },
      pte: pte('0x401000', '0x1b7c4', 0x25, false),
      procs: { p2: { vm: helloVm('partial') } },
      tlb: {
        [ci]: [
          ...(single ? [BASH_TLB] : []),
          { vpn: '0x401', pfn: '0x1b7c4', pcid: 5, what: 'hello .text' },
        ],
      },
      frames: [
        ...BASE_FRAMES,
        { pfn: '0x11d02', use: 'frame.pt', params: { p: 'P2 hello' }, tone: 'muted' },
        {
          pfn: '0x0a11f…',
          use: 'frame.anon',
          params: { p: 'P1', what: 'bash pages' },
          tone: 'muted',
        },
        { ...TEXT_PAGE, tone: 'ok' },
      ],
      regs: { [ci]: HELLO_START },
      code: {
        [ci]: [
          { listing: 'procKernel', marks: ['fault'] },
          { listing: 'helloAsm', marks: ['entry'] },
        ],
      },
      stack: { [ci]: ['_start'] },
      ns: 1_500,
      lessons: ['demand-paging', 'fs-performance', 'paging-translation'],
      message: { path: ['isr', 'pcache'], label: 'filemap_map_pages()', kind: 'control' },
      cells: { 'ram.buf': { text: 'rp.cell.mapped', tone: 'ok' } },
      cpus: { [ci]: { mode: 'user', running: 'run.p2' } },
      active: ['ram.buf'],
    });
    ev.push({
      narration: 'rp.write',
      pte: pte('0x498000', '0x1b7c5', 0x25, true),
      tlb: {
        [ci]: [
          ...(single ? [BASH_TLB] : []),
          { vpn: '0x401', pfn: '0x1b7c4', pcid: 5, what: 'hello .text' },
          { vpn: '0x498', pfn: '0x1b7c5', pcid: 5, what: 'hello .rodata' },
        ],
      },
      frames: [
        ...BASE_FRAMES,
        { pfn: '0x11d02', use: 'frame.pt', params: { p: 'P2 hello' }, tone: 'muted' },
        {
          pfn: '0x0a11f…',
          use: 'frame.anon',
          params: { p: 'P1', what: 'bash pages' },
          tone: 'muted',
        },
        TEXT_PAGE,
        RODATA_PAGE,
      ],
      regs: {
        [ci]: {
          rip: '0x401a3c <write+20>',
          rsp: '0x7ffd3c18e6b8',
          rax: '0x6 (SYS_write = 0x1 on entry; returns 6)',
          rdi: '0x1 (stdout)',
          rsi: '0x498004 ("hello\\n")',
          rdx: '0x6',
          cr2: '0x498004 ("hello\\n" in .rodata)',
        },
      },
      code: {
        [ci]: [
          { listing: 'helloC', marks: ['write'] },
          { listing: 'helloAsm', marks: ['write'] },
        ],
      },
      stack: { [ci]: ['write', 'main', '__libc_start_call_main', '_start'] },
      // In this model the string's .rodata page is still untouched, so the kernel's copy from it
      // takes a page fault in kernel mode, served from the page cache like the code page. (In a
      // real static binary libc start-up has usually mapped that page already: Fix13
      // L-run-program-02.)
      // two TLB misses: the copy's access that faults, and its retry (counting.ts)
      counts: { exception: 1, tlbMiss: 2, copyBytes: 6 },
      faultInKernel: true,
      procs: { p2: { vm: helloVm('partial', 'partial') } },
      ns: 6_500,
      lessons: ['system-call-path', 'io-interface'],
      message: {
        path: ['p2', 'syscall', 'driver', c, ...viaBus(c, 'display').slice(1)],
        label: 'write(1, "hello\\n", 6)',
        kind: 'data',
      },
      cells: { display: { text: 'cell.text', params: { s: 'hello' }, tone: 'ok' } },
    });
    ev.push({
      narration: 'rp.exit',
      pte: null,
      // exit_mmap() unmaps hello and flushes its TLB entries on this CPU (tlb_finish_mmu()).
      tlb: { [ci]: single ? [BASH_TLB] : [] },
      regs: {
        [ci]: {
          ...k(CHILD_PID, 'do_exit', 300, 4),
          rax: '0xe7 (SYS_exit_group)',
          rdi: '0x0 (status)',
          rsi: '0x0',
          rdx: '0x0',
          // The CPU keeps using hello's top-level page table until it switches to another task.
          cr3: '0x11d02000 (hello’s, until the switch)',
        },
      },
      code: {
        [ci]: [
          { listing: 'helloC', marks: ['exit'] },
          { listing: 'helloAsm', marks: ['exit'] },
          { listing: 'procKernel', marks: ['exit'] },
        ],
      },
      stack: { [ci]: ['do_exit', 'do_group_exit', '__x64_sys_exit_group', ...SYS] },
      // exit_mm() drops the address space: its mappings and lower page tables are freed now, the
      // top-level table only after a switch to a user task. hello's text stays in the page cache.
      frames: [
        ...BASE_FRAMES,
        { pfn: '0x11d02', use: 'frame.ptExit', params: { p: 'P2 hello' }, tone: 'muted' },
        {
          pfn: '0x0a11f…',
          use: 'frame.anon',
          params: { p: 'P1', what: 'bash pages' },
          tone: 'muted',
        },
        TEXT_PAGE,
        { ...RODATA_PAGE, tone: 'muted' },
      ],
      ns: 30_000,
      lessons: ['process-lifecycle', 'signals'],
      message: { path: ['p2', 'syscall', 'sched'], label: 'exit(0) → SIGCHLD', kind: 'control' },
      procs: {
        p2: { status: 'terminated', fds: [], vm: undefined, cr3: '—' },
        p1: { status: 'ready', waitOn: undefined },
      },
      cells: {
        'ram.buf': { text: 'rp.cell.inCache', tone: 'muted' },
        'ram.pc': { text: 'rp.cell.bash', tone: 'muted' },
      },
      cpus: single
        ? { 0: { mode: 'kernel', running: 'run.sched' } }
        : { 1: { mode: 'kernel', running: 'run.sched' } },
    });
    ev.push({
      narration: single ? 'rp.back.1' : 'rp.back.2',
      counts: single ? undefined : { interrupt: 1 },
      regs: single
        ? { 0: { ...BASH_BACK, cr3: undefined } }
        : { 0: BASH_BACK, 1: { ...IDLE_SWITCH_1, cr3: undefined } },
      frames: [
        ...BASE_FRAMES,
        // One core: switching to bash (a user task) drops hello's mm, so its PGD is freed. Two
        // cores: CPU 1 switches to idle, which takes over hello's mm as its lazy-TLB active_mm;
        // the PGD is freed only when CPU 1 next runs a user task (context_switch()).
        single
          ? { pfn: '0x11d02', use: 'frame.free', tone: 'muted' }
          : { pfn: '0x11d02', use: 'frame.ptLazy', params: { p: 'P2 hello' }, tone: 'muted' },
        {
          pfn: '0x0a11f…',
          use: 'frame.anon',
          params: { p: 'P1', what: 'bash pages' },
          tone: 'muted',
        },
        TEXT_PAGE,
        { ...RODATA_PAGE, tone: 'muted' },
      ],
      code: single
        ? { 0: [{ listing: 'bashC', marks: ['wait', 'prompt'] }] }
        : { 0: [{ listing: 'bashC', marks: ['wait', 'prompt'] }], 1: IDLE_CODE },
      stack: single ? { 0: BACK_STACK } : { 0: BACK_STACK, 1: IDLE_STACK },
      ns: 3_000,
      lessons: single
        ? ['process-lifecycle', 'context-switch']
        : ['process-lifecycle', 'process-states'],
      message: { path: ['sched', 'p1'], label: 'waitpid() → 2831', kind: 'control' },
      procs: { p1: { status: 'running' }, p2: { status: 'absent' } },
      cpus: single
        ? { 0: { mode: 'user', running: 'run.p1' } }
        : { 0: { mode: 'user', running: 'run.p1' }, 1: { mode: 'idle', running: 'run.idle' } },
      cells: {
        'ram.kernel': { text: 'rp.cell.pcb1', tone: 'muted' },
        display: { text: 'cell.text', params: { s: 'hello ⏎ $' }, tone: 'ok' },
      },
    });
    ev.push({
      narration: 'rp.done',
      ns: 0,
      lessons: ['process-lifecycle'],
      active: ['p1', 'display'],
    });
    return ev;
  },
};
