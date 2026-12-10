import { KERNEL_FRAMES, vm } from './memory';
import { NOBODY, fds } from './pcb';
import {
  IDLE_CODE,
  IDLE_REGS,
  IDLE_REGS_1,
  IDLE_STACK,
  IF_OFF,
  IF_ON,
  IF_START,
  LIBC,
  OFF,
  kstack,
  ksym,
  userSaved,
  usym,
} from './cpu';
import { viaBus } from '../components';
import type { Cell, Scenario, ScenarioEvent } from '../engine';

export type BootVariant = 'uefi';

const INIT_BIN = 0x55a3e1000000n;
const LOADER_FRAME = {
  pfn: '0x7e8d1…',
  use: 'frame.boot',
  params: { what: 'boot loader (.efi)' },
  tone: 'ok',
} as const;
const INITRAMFS_FRAMES = {
  pfn: '0x3f000…',
  use: 'frame.boot',
  params: { what: 'initramfs' },
  tone: 'ok',
} as const;
const GETTY_BIN = 0x5581c2000000n;
/** UEFI firmware's identity map (virtual = physical), set up early in the PEI/DXE phases. */
const FW_CR3 = '0x7fa01000 (firmware identity map)';
/** systemd from the real root file system, after execve() replaced /init. */
const SYSTEMD_BIN = 0x5639b2a00000n;
const SYSTEMD_VM = [
  vm('0x5639b2a00000', '0x5639b2a9c000', 'r-x', '/usr/lib/systemd/systemd'),
  vm('0x5639b3c10000', '0x5639b3e52000', 'rw-', '[heap]'),
  vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
  vm('0x7ffc9e382000', '0x7ffc9e3a3000', 'rw-', '[stack]'),
];
/**
 * Firmware and boot loader run with paging identity-mapped below 4 GiB (or in real mode). During
 * UEFI boot services interrupts are enabled (UEFI 2.10 §2.3.4: only the boot-services timer is
 * serviced, drivers poll), so IF = 1; only the reset state has RFLAGS = 0x2 (Fix10 L-boot-01).
 */
const fw = (rip: string) => ({
  rip,
  rsp: '0x7fe8ff00',
  rflags: IF_START,
  rax: '0x0',
  rdi: '0x0',
  rsi: '0x0',
  rdx: '0x0',
  cr2: '0x0',
});
const kinit = (fn: string, off: number, depth = 0) => ({
  rip: ksym(fn, off),
  rsp: kstack(1, depth),
  rflags: IF_ON,
});
const KINIT = ['kernel_init_freeable', 'kernel_init', 'ret_from_fork'];
/** systemd in manager_loop(), one frame below main() (and above the RSP it has in epoll_wait()). */
const MANAGER_LOOP = {
  rip: usym(SYSTEMD_BIN, 'manager_loop', 64),
  rsp: '0x7ffc9e3a1e00',
  rax: '0x32c (child PID 812)',
};
const GETTY_START = {
  rip: usym(GETTY_BIN, 'main'),
  rsp: '0x7ffd90a1c7f0',
  rax: '0x0',
  rdi: '0x3 (argc)',
  rsi: '0x7ffd90a1c808 (argv)',
  rdx: '0x7ffd90a1c828 (envp)',
  rflags: IF_ON,
  cr2: '0x0',
};
/**
 * agetty is dynamically linked: execve() maps it and its interpreter ld.so (above libc, as the
 * kernel places it) and starts at ld.so's `_start`; ld.so maps libc before agetty's own code runs
 * (binfmt_elf.c; Fix14 L-boot-01).
 */
const LDSO = 0x7f1c2abe0000n;
const GETTY_TEXT = vm('0x5581c2000000', '0x5581c2020000', 'r-x', '/sbin/agetty');
const LDSO_VM = vm('0x7f1c2abe0000', '0x7f1c2ac0b000', 'r-x', 'ld-linux-x86-64.so.2');
const GETTY_STACK = vm('0x7ffd909fd000', '0x7ffd90a1e000', 'rw-', '[stack]');
/** Right after execve(): agetty, ld.so and the stack only. */
const GETTY_VM_EXEC = [GETTY_TEXT, LDSO_VM, GETTY_STACK];
/** Once ld.so has run: libc is mapped too. */
const GETTY_VM = [
  GETTY_TEXT,
  vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
  LDSO_VM,
  GETTY_STACK,
];
const GETTY = {
  rip: usym(LIBC, 'write', 20),
  rsp: '0x7ffd90a1c7c0',
  rax: '0x7 (wrote 7 bytes)',
  rdi: '0x1 (stdout)',
  rsi: '0x5581c2004010 ("login: ")',
  rdx: '0x7',
  rflags: IF_ON,
  cr2: '0x0',
};

const EMPTY: Cell = { text: 'cell.empty', tone: 'muted' };
const LOADED: Cell = { text: 'cell.loaded', tone: 'ok' };

/**
 * Power-on to a login prompt on an x86-64 PC with UEFI firmware and Linux. Dual core adds the
 * bring-up of the second core by inter-processor interrupts and lets the login prompt run there.
 */
export const boot: Scenario<BootVariant> = {
  id: 'boot',
  title: 'scenario.boot',
  variants: ['uefi'],
  variantLabel: () => 'variant.uefi',
  observe: [
    { cmd: 'systemd-analyze', desc: 'obs.boot.0' },
    { cmd: 'journalctl -k -b', desc: 'obs.boot.1' },
    { cmd: 'cat /proc/cmdline', desc: 'obs.boot.2' },
    { cmd: 'ps -o pid,ppid,comm -p 1', desc: 'obs.boot.3' },
    { cmd: 'lsmod | head', desc: 'obs.boot.4' },
  ],
  initial: ({ cores }) => ({
    cores,
    cpus: Array.from({ length: cores }, () => ({
      mode: 'off' as const,
      running: 'run.none' as const,
    })),
    procs: {
      p1: {
        status: 'absent',
        cpu: 0,
        label: 'prog.init',
        pid: 1,
        ppid: 0,
        cr3: '0x0b2e1000',
        fds: fds('/dev/console'),
        vm: [
          vm('0x55a3e1000000', '0x55a3e1180000', 'r-x', '/init (initramfs)'),
          vm('0x55a3e2400000', '0x55a3e2600000', 'rw-', '[heap]'),
          vm('0x7ffe2b8a9000', '0x7ffe2b8ca000', 'rw-', '[stack]'),
        ],
      },
      p2: {
        status: 'absent',
        cpu: cores - 1,
        label: 'prog.getty',
        pid: 812,
        ppid: 1,
        cr3: '0x0c41a000',
        fds: fds('/dev/tty1'),
        vm: GETTY_VM_EXEC,
      },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    regs: Array.from({ length: cores }, () => OFF),
    code: Array.from({ length: cores }, () => []),
    stack: Array.from({ length: cores }, () => []),
    labels: {
      blk: 'lbl.kinit',
      driver: 'lbl.drivers',
      'ram.kernel': 'lbl.ram.kernel',
      'ram.pc': 'lbl.ram.initramfs',
      'ram.buf': 'lbl.ram.loader',
    },
    cells: {
      'ram.kernel': EMPTY,
      'ram.pc': EMPTY,
      'ram.buf': EMPTY,
      firmware: { text: 'cell.idle', tone: 'muted' },
      disk: { text: 'cell.idle', tone: 'muted' },
      display: EMPTY,
    },
  }),
  script: ({ cores }) => {
    const single = cores === 1;
    const ev: ScenarioEvent[] = [];
    ev.push({
      narration: single ? 'boot.power.1' : 'boot.power.2',
      regs: {
        0: {
          // Real mode after reset: IP = 0xFFF0 with a hidden CS base of 0xFFFF0000, so the first fetch
          // goes to physical 0xFFFFFFF0 (Intel SDM Vol. 3A, Table 9-1; Fix13 L-boot-01).
          ...fw('0xfff0 <reset_vector>'),
          rsp: '0x0',
          rflags: '0x2',
          rdx: '0x000a0671 (CPU signature)',
        },
      },
      code: { 0: [{ listing: 'resetVector', marks: ['reset'] }] },
      stack: { 0: ['reset_vector'] },
      // Power rails settle (the supply's power-good signal) before the CPU leaves reset.
      ns: 100_000_000,
      lessons: ['boot-process', 'system-organization'],
      message: {
        path: ['cpu0', ...viaBus('cpu0', 'firmware').slice(1)],
        label: 'fetch 0xFFFFFFF0',
        kind: 'control',
      },
      cpus: { 0: { mode: 'firmware', running: 'run.firmware' } },
      cells: { firmware: { text: 'cell.running', tone: 'ok' } },
    });
    ev.push({
      narration: 'boot.post',
      // From here on the firmware runs in 64-bit long mode on its own identity-mapped page tables.
      regs: { 0: { ...fw('0xfff2a3c0 <dxe_dispatcher>'), cr3: FW_CR3 } },
      code: { 0: [{ listing: 'resetVector', marks: ['post'] }] },
      stack: { 0: ['dxe_dispatcher', 'firmware_entry'] },
      ns: 3_000_000_000,
      lessons: ['boot-process', 'io-hardware'],
      active: ['ram', 'intc', 'keyboard', 'display', 'disk'],
    });
    ev.push({
      narration: 'boot.loader',
      frames: [LOADER_FRAME],
      regs: { 0: fw('0x7e8d1000 <efi_main>') },
      code: { 0: [{ listing: 'resetVector', marks: ['loader'] }] },
      stack: { 0: ['efi_main', 'boot_manager'] },
      ns: 200_000_000,
      counts: { diskIo: 1, dmaBytes: 2_000_000 },
      lessons: ['boot-process'],
      message: { path: viaBus('disk', 'ram.buf'), label: 'read ESP: boot loader', kind: 'data' },
      cpus: { 0: { running: 'run.loader' } },
      cells: { 'ram.buf': LOADED },
    });
    ev.push({
      narration: 'boot.kernel',
      frames: [LOADER_FRAME, KERNEL_FRAMES, INITRAMFS_FRAMES],
      // GRUB's `linux` command loaded the kernel; its `initrd` command is now loading the initramfs.
      regs: { 0: fw('0x7e8d2c10 <grub_cmd_initrd+80>') },
      code: { 0: [{ listing: 'bootLoader', marks: ['kernel'] }] },
      stack: { 0: ['grub_cmd_initrd', 'grub_main', 'efi_main'] },
      ns: 300_000_000,
      counts: { diskIo: 1, dmaBytes: 60_000_000 },
      lessons: ['boot-process', 'storage-hierarchy'],
      message: { path: viaBus('disk', 'ram.kernel'), label: 'vmlinuz + initramfs', kind: 'data' },
      active: ['ram.pc'],
      cells: { 'ram.kernel': LOADED, 'ram.pc': LOADED },
    });
    ev.push({
      narration: 'boot.entry',
      // startup_64 runs on the boot page tables (early_top_pgt); setup_arch() replaces them.
      regs: {
        0: {
          rip: ksym('start_kernel'),
          rsp: '0xffffffff82a03f58',
          rflags: IF_OFF,
          cr3: '0x02b8c000 <early_top_pgt>',
        },
      },
      code: { 0: [{ listing: 'bootKernel', marks: ['entry'] }] },
      stack: { 0: ['start_kernel', 'x86_64_start_kernel'] },
      ns: 1_000_000,
      lessons: ['boot-process', 'dual-mode'],
      message: {
        path: [...viaBus('ram.kernel', 'cpu0')],
        label: 'jump to kernel entry',
        kind: 'control',
      },
      cpus: { 0: { mode: 'kernel', running: 'run.kinit' } },
      cells: { firmware: { text: 'cell.idle', tone: 'muted' } },
    });
    ev.push({
      narration: 'boot.setup',
      // one frame below start_kernel's
      regs: {
        0: {
          rip: ksym('trap_init', 20),
          rsp: '0xffffffff82a03f18',
          rflags: IF_OFF,
          cr3: undefined,
        },
      },
      code: { 0: [{ listing: 'bootKernel', marks: ['setup', 'rest'] }] },
      stack: { 0: ['trap_init', 'start_kernel', 'x86_64_start_kernel'] },
      ns: 200_000_000,
      lessons: ['paging-translation', 'interrupts', 'timer-protection'],
      message: { path: ['blk', 'cpu0'], label: 'CR3, IDT, APIC timer', kind: 'control' },
      active: ['cpu0.tlb', 'cpu0.timer', 'syscall', 'isr', 'sched'],
    });
    if (!single) {
      ev.push({
        narration: 'boot.smp',
        regs: { 0: kinit('do_boot_cpu', 200, 6), 1: IDLE_REGS_1 },
        code: { 0: [{ listing: 'bootKernel', marks: ['smp'] }], 1: IDLE_CODE },
        stack: {
          0: ['do_boot_cpu', 'native_kick_ap', 'bringup_cpu', 'smp_init', ...KINIT],
          1: IDLE_STACK,
        },
        // INIT and SIPI are special IPI delivery modes, not vectored interrupts: they do not go
        // through the IDT and /proc/interrupts does not count them.
        ns: 10_000_000,
        focus: 0,
        lessons: ['multiprocessor-architecture', 'multiprocessor-scheduling'],
        message: { path: viaBus('cpu0', 'cpu1'), label: 'INIT + SIPI (IPI)', kind: 'interrupt' },
        cpus: { 1: { mode: 'idle', running: 'run.idle' } },
      });
    }
    ev.push({
      narration: 'boot.drivers',
      regs: { 0: kinit('nvme_probe', 60, 6) },
      code: { 0: [{ listing: 'bootKernel', marks: ['drivers'] }] },
      stack: {
        0: [
          'nvme_probe',
          'local_pci_probe',
          'really_probe',
          'driver_probe_device',
          'do_basic_setup',
          ...KINIT,
        ],
      },
      ns: 500_000_000,
      lessons: ['kernel-modules', 'io-hardware'],
      message: {
        path: ['driver', 'cpu0', ...viaBus('cpu0', 'disk').slice(1)],
        label: 'PCI probe: NVMe',
        kind: 'control',
      },
      active: ['keyboard', 'display'],
    });
    ev.push({
      narration: 'boot.init',
      frames: [
        KERNEL_FRAMES,
        INITRAMFS_FRAMES,
        { pfn: '0x0b2e1', use: 'frame.pt', params: { p: 'P1 /init' }, tone: 'ok' },
      ],
      regs: {
        0: {
          rip: usym(INIT_BIN, '_start'),
          rsp: '0x7ffe2b8c9f10',
          rax: '0x0',
          rdi: '0x0',
          rsi: '0x0',
          rdx: '0x0',
          rflags: IF_START, // a fresh program: start_thread() sets only IF
          cr2: '0x0',
        },
      },
      // The CPU is now in user mode at /init's entry; the kernel line that got it there stays visible.
      code: {
        0: [
          { listing: 'initC', marks: ['start'] },
          { listing: 'bootKernel', marks: ['init'] },
        ],
      },
      stack: { 0: ['_start'] },
      ns: 100_000_000,
      lessons: ['process-lifecycle', 'boot-process', 'dual-mode'],
      message: { path: ['sched', 'p1'], label: 'run /init', kind: 'control' },
      procs: { p1: { status: 'running' } },
      cpus: { 0: { mode: 'user', running: 'run.p1' } },
      cells: { 'ram.buf': EMPTY },
    });
    ev.push({
      narration: 'boot.mount',
      // execve() does not return: the CPU leaves the kernel at the entry of the new image, and
      // systemd has reached its main() here.
      // (well past its entry: the flags are no longer the fresh image's IF_START)
      regs: {
        0: {
          rip: usym(SYSTEMD_BIN, 'main', 120),
          rsp: '0x7ffc9e3a1e40',
          rax: '0x0',
          rflags: IF_ON,
        },
      },
      code: { 0: [{ listing: 'initC', marks: ['mount'] }] },
      stack: { 0: ['main', '__libc_start_call_main'] },
      ns: 300_000_000,
      counts: { syscall: 1, diskIo: 1 },
      lessons: ['mounting', 'process-lifecycle'],
      message: { path: ['p1', 'syscall', 'vfs'], label: 'mount("/") + execve', kind: 'control' },
      // A new image means a new address space: new page tables, so a new CR3 value.
      procs: { p1: { label: 'prog.systemd', cr3: '0x0b7f4000', vm: SYSTEMD_VM } },
      frames: [
        KERNEL_FRAMES,
        { pfn: '0x0b7f4', use: 'frame.pt', params: { p: 'P1 systemd' }, tone: 'ok' },
      ],
      cells: {
        disk: { text: 'cell.mounted', tone: 'ok' },
        'ram.pc': EMPTY,
      },
    });
    ev.push({
      narration: single ? 'boot.services.1' : 'boot.services.2',
      regs: single ? { 0: MANAGER_LOOP } : { 0: MANAGER_LOOP, 1: GETTY_START },
      // fork() + execve() gave P2 page tables of its own (its CR3 value)
      frames: [
        KERNEL_FRAMES,
        { pfn: '0x0b7f4', use: 'frame.pt', params: { p: 'P1 systemd' }, tone: 'ok' },
        { pfn: '0x0c41a', use: 'frame.pt', params: { p: 'P2 agetty' }, tone: 'ok' },
      ],
      // P1 is still in manager_loop (user mode): it calls epoll_wait() only in the next step
      code: single
        ? { 0: [{ listing: 'initC', marks: ['fork'] }] }
        : {
            0: [{ listing: 'initC', marks: ['fork'] }],
            1: [{ listing: 'gettyC', marks: ['start'] }],
          },
      stack: single
        ? { 0: ['manager_loop', 'main'] }
        : { 0: ['manager_loop', 'main'], 1: ['main'] },
      ns: 1_000_000_000,
      // The child's execve(): on CPU 0 in between (two switches) or on CPU 1.
      counts: single ? { syscall: 1, contextSwitch: 2 } : { syscall: 1, interrupt: 1 },
      syscallsOn: single ? undefined : { 1: 1 },
      lessons: single
        ? ['process-lifecycle', 'os-services']
        : ['process-lifecycle', 'os-services', 'multiprocessor-scheduling'],
      message: { path: ['p1', 'syscall', 'sched'], label: 'fork() + execve()', kind: 'control' },
      // On two cores agetty is already in main(), so ld.so has mapped libc.
      procs: single ? { p2: { status: 'ready' } } : { p2: { status: 'running', vm: GETTY_VM } },
      // execve() left the new process's saved user state at the entry point of its
      // interpreter, ld.so, which will map libc before agetty's own code runs.
      ptRegs: single
        ? { p2: userSaved(usym(LDSO, '_start'), '0x7ffd90a1c7f0', IF_START) }
        : undefined,
      cpus: single ? undefined : { 1: { mode: 'user', running: 'run.p2' } },
    });
    const cpu = single ? 'cpu0' : 'cpu1';
    ev.push({
      narration: single ? 'boot.prompt.1' : 'boot.prompt.2',
      regs: single ? { 0: GETTY } : { 0: IDLE_REGS, 1: GETTY },
      // CPU 0 first runs P1 into epoll_wait() (it blocks), then P2 (one core) or idles (two)
      code: single
        ? {
            0: [
              { listing: 'initC', marks: ['wait'] },
              { listing: 'gettyC', marks: ['prompt'] },
            ],
          }
        : {
            0: [{ listing: 'initC', marks: ['wait'] }, ...IDLE_CODE],
            1: [{ listing: 'gettyC', marks: ['prompt'] }],
          },
      stack: single ? { 0: ['write', 'main'] } : { 0: IDLE_STACK, 1: ['write', 'main'] },
      // A few microseconds of syscall and tty work plus drawing seven glyphs on the console.
      ns: 20_000,
      // systemd's epoll_wait(): on CPU 0 while P2 writes from CPU 1 on two cores.
      counts: { syscall: 1, copyBytes: 7 },
      syscallsOn: single ? undefined : { 0: 1 },
      lessons: ['io-interface', 'os-services'],
      message: {
        path: ['p2', 'syscall', 'driver', cpu, ...viaBus(cpu, 'display').slice(1)],
        label: 'write("login: ")',
        kind: 'data',
      },
      ptRegs: { p1: userSaved(usym(LIBC, 'epoll_wait', 20), '0x7ffc9e3a1df8') },
      procs: single
        ? {
            p1: { status: 'waiting', waitOn: 'wait.events' },
            p2: { status: 'running', vm: GETTY_VM },
          }
        : { p1: { status: 'waiting', waitOn: 'wait.events' } },
      cpus: single
        ? { 0: { mode: 'user', running: 'run.p2' } }
        : { 0: { mode: 'idle', running: 'run.idle' } },
      cells: { display: { text: 'cell.prompt', tone: 'ok' } },
    });
    ev.push({
      narration: 'boot.done',
      ns: 0,
      lessons: ['boot-process'],
      active: ['p1', 'p2', 'display'],
    });
    return ev;
  },
};
