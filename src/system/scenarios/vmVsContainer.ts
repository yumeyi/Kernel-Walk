import { KERNEL_FRAMES, pte, vm } from './memory';
import { EDITOR, NOBODY } from './pcb';
import {
  EDITOR_CODE,
  EDITOR_REGS,
  EDITOR_STACK,
  IF_OFF,
  IF_ON,
  LIBC,
  kstack,
  ksym,
  userSaved,
  usym,
  SYSCALL_CALL,
} from './cpu';
import type { Regs, Scenario, ScenarioEvent } from '../engine';

export type VmVariant = 'container' | 'vm';

const BIN = 0x55a010000000n;
const CTR_PCB = {
  pid: 7410,
  ppid: 7400, // containerd-shim
  cr3: '0x1c200000',
  fds: ['0 → /dev/null', '1 → pipe:[91200]', '2 → pipe:[91201]', '3 → /etc/nginx/nginx.conf'],
  vm: [
    vm('0x55a010000000', '0x55a0100c0000', 'r-x', '/usr/sbin/nginx'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffd88100000', '0x7ffd88121000', 'rw-', '[stack]'),
  ],
};
/** The host side of a VM: one QEMU thread per virtual CPU, sitting in ioctl(KVM_RUN). */
const VM_PCB = {
  pid: 8812,
  ppid: 1,
  cr3: '0x20840000',
  fds: ['0 → /dev/null', '3 → /dev/kvm', '4 → /var/lib/libvirt/images/disk.qcow2'],
  vm: [
    vm('0x55c3a1000000', '0x55c3a1d00000', 'r-x', '/usr/bin/qemu-system-x86_64'),
    vm('0x7f1000000000', '0x7f1100000000', 'rw-', 'guest RAM (4 GiB, mapped by EPT)'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffd40100000', '0x7ffd40121000', 'rw-', '[stack]'),
  ],
};

const CTR_USER = {
  rip: usym(BIN, 'open_config', 14),
  rsp: '0x7ffd88120e40',
  rax: '0x0',
  rdi: '0x55a010090200 ("/data/config")',
  rsi: '0x0 (O_RDONLY)',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
/** openat() returns into glibc's open64() wrapper, right after its `syscall` instruction. */
const CTR_RET = userSaved(usym(LIBC, 'open64', 64), '0x7ffd88120e18');
/**
 * open64() enters the kernel as openat(AT_FDCWD, path, flags). `syscall` changes only RAX, RCX and
 * R11, so RDI/RSI/RDX hold the same arguments on entry and on return (Fix13 L-vm-vs-container-01).
 */
const OPENAT_ARGS = {
  rdi: '0xffffffffffffff9c (AT_FDCWD)',
  rsi: '0x55a010090200 ("/data/config")',
  rdx: '0x0 (O_RDONLY)',
};

/** The guest kernel's code: guest-virtual addresses, translated by the guest's page tables. */
const GUEST_TEXT = 0xffffffffc0a10000n;
const GUEST_CR3 = '0x01a2b000 (guest’s own page tables; EPT root in the VMCS)';
const VM_GUEST: Regs = {
  rip: usym(GUEST_TEXT, 'vp_notify', 20),
  rsp: '0xffffc90000123d48',
  rax: '0x0 (queue 0)',
  rdi: '0xffff888004a3c000 (vq)',
  rsi: '0x0',
  rdx: '0xc050 (notify port)',
  rflags: IF_ON,
  cr2: '0x0',
  cr3: GUEST_CR3,
};
/**
 * Before the notify: the driver is still in virtqueue_add_split(), filling the avail ring (the
 * `ring` line); the notify port is not in RDX yet.
 */
const VM_GUEST_ADD: Regs = {
  ...VM_GUEST,
  rip: usym(GUEST_TEXT, 'virtqueue_add_split', 180),
  rax: '0x0',
  rdx: '0x1',
};
const GUEST_ADD_STACK = [
  'virtqueue_add_split',
  'virtqueue_add_sgs',
  'virtio_queue_rq',
  'blk_mq_dispatch_rq_list',
];
/** QEMU's own user state, saved when its vCPU thread entered the kernel with ioctl(KVM_RUN). */
const QEMU_SAVED = userSaved(usym(LIBC, 'ioctl', 11), '0x7ffd40120a88');
const KVM_RUN_STACK = [
  'vcpu_enter_guest',
  'vcpu_run',
  'kvm_arch_vcpu_ioctl_run',
  'kvm_vcpu_ioctl',
  '__x64_sys_ioctl',
];

export const vmVsContainer: Scenario<VmVariant> = {
  id: 'vm-vs-container',
  title: 'scenario.vm-vs-container',
  variants: ['container', 'vm'],
  variantLabel: (v) => (v === 'container' ? 'variant.container' : 'variant.vm'),
  observe: [
    { cmd: 'lsns -p <pid>', desc: 'vc.obs.0' },
    { cmd: 'grep Seccomp /proc/<pid>/status', desc: 'vc.obs.1' },
    { cmd: 'sudo perf kvm stat live', desc: 'vc.obs.2' },
    { cmd: 'grep -o -w -E "vmx|svm|ept" /proc/cpuinfo | sort -u', desc: 'vc.obs.3' },
  ],
  initial: ({ cores, variant }) => {
    const ctr = variant === 'container';
    return {
      cores,
      cpus: [
        { mode: ctr ? 'user' : 'guest', running: 'run.p1' },
        ...(cores === 2 ? [{ mode: 'user' as const, running: 'run.p2' as const }] : []),
      ],
      procs: {
        p1: {
          status: 'running',
          cpu: 0,
          label: ctr ? 'vc.prog.ctr' : 'vc.prog.vm',
          ...(ctr ? CTR_PCB : VM_PCB),
        },
        p2:
          cores === 1
            ? { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY }
            : { status: 'running', cpu: 1, label: 'prog.editor', ...EDITOR },
        p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
      },
      ptRegs: ctr ? undefined : { p1: QEMU_SAVED },
      labels: ctr
        ? { pcache: 'vc.lbl.seccomp', 'ram.buf': 'vc.ram.guest' }
        : {
            syscall: 'vc.lbl.vmm',
            'ram.pc': 'vc.lbl.ept',
            'ram.buf': 'vc.ram.guest',
          },
      cells: {
        'ram.buf': ctr
          ? { text: 'vc.cell.ns', tone: 'accent' }
          : { text: 'vc.cell.ept', tone: 'accent' },
      },
      regs: [ctr ? CTR_USER : VM_GUEST_ADD, ...(cores === 2 ? [EDITOR_REGS] : [])],
      code: [
        ctr
          ? [{ listing: 'containerAppC', marks: ['open'] }]
          : [{ listing: 'vmGuestC', marks: ['ring'] }],
        ...(cores === 2 ? [EDITOR_CODE] : []),
      ],
      stack: [
        ctr ? ['open_config', 'main'] : GUEST_ADD_STACK,
        ...(cores === 2 ? [EDITOR_STACK] : []),
      ],
      frames: ctr
        ? [
            KERNEL_FRAMES,
            { pfn: '0x1c200', use: 'frame.pt', params: { p: 'nginx (container)' }, tone: 'accent' },
          ]
        : [
            KERNEL_FRAMES,
            { pfn: '0x20840', use: 'frame.pt', params: { p: 'QEMU (host)' }, tone: 'muted' },
            {
              pfn: '0x2f1a0',
              use: 'frame.slab',
              params: { what: 'EPT of the VM' },
              tone: 'accent',
            },
            {
              pfn: '0x5c000–0x15bfff',
              use: 'frame.anon',
              params: { p: 'QEMU', what: 'guest RAM' },
              tone: 'muted',
            },
          ],
    };
  },
  script: ({ variant }) => {
    const ev: ScenarioEvent[] = [];

    if (variant === 'container') {
      ev.push({
        narration: 'vc.ctr.start',
        ns: 0,
        lessons: ['containers', 'protection-domains'],
        active: ['p1', 'cpu0'],
      });
      ev.push({
        narration: 'vc.ctr.trap',
        ns: 100,
        lessons: ['system-call-path', 'dual-mode'],
        message: { path: ['p1', 'syscall'], label: 'syscall (openat)', kind: 'control' },
        cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
        ptRegs: { p1: CTR_RET },
        regs: {
          0: {
            rip: ksym('entry_SYSCALL_64', SYSCALL_CALL),
            rsp: kstack(CTR_PCB.pid),
            rax: '0x101 (SYS_openat)',
            ...OPENAT_ARGS,
            rflags: IF_OFF,
          },
        },
        code: { 0: [{ listing: 'syscallEntry', marks: ['entry'] }] },
        stack: { 0: ['entry_SYSCALL_64'] },
      });
      ev.push({
        narration: 'vc.ctr.seccomp',
        ns: 120,
        lessons: ['containers', 'sandboxing'],
        message: { path: ['syscall', 'pcache'], label: 'seccomp_run_filters()', kind: 'control' },
        regs: {
          0: { rip: ksym('seccomp_run_filters', 18), rsp: kstack(CTR_PCB.pid, 2), rflags: IF_ON },
        },
        code: { 0: [{ listing: 'containerKernel', marks: ['seccomp'] }] },
        stack: {
          0: [
            'seccomp_run_filters',
            '__seccomp_filter',
            'syscall_trace_enter',
            'do_syscall_64',
            'entry_SYSCALL_64',
          ],
        },
        cells: { 'ram.buf': { text: 'vc.cell.allow', tone: 'ok' } },
      });
      ev.push({
        narration: 'vc.ctr.vfs',
        ns: 220,
        lessons: ['vfs', 'containers'],
        message: { path: ['pcache', 'vfs'], label: 'do_filp_open(mntns)', kind: 'control' },
        regs: { 0: { rip: ksym('path_openat', 40), rsp: kstack(CTR_PCB.pid, 3) } },
        code: { 0: [{ listing: 'containerKernel', marks: ['vfs'] }] },
        stack: {
          0: ['path_openat', 'do_filp_open', 'do_sys_openat2', 'do_syscall_64', 'entry_SYSCALL_64'],
        },
        cells: { 'ram.buf': { text: 'vc.cell.ns', tone: 'ok' } },
      });
      ev.push({
        narration: 'vc.ctr.ret',
        ns: 100,
        lessons: ['containers', 'dual-mode'],
        message: { path: ['syscall', 'p1'], label: 'sysret: fd = 4', kind: 'control' },
        cpus: { 0: { mode: 'user', running: 'run.p1' } },
        procs: { p1: { fds: [...CTR_PCB.fds, '4 → /data/config (pos 0)'] } },
        regs: { 0: { ...CTR_USER, ...CTR_RET, ...OPENAT_ARGS, rax: '0x4 (fd)' } },
        code: {
          0: [
            { listing: 'syscallEntry', marks: ['exit'] },
            { listing: 'containerAppC', marks: ['open'] },
          ],
        },
        stack: { 0: ['open64', 'open_config', 'main'] },
      });
    } else {
      ev.push({
        narration: 'vc.vm.start',
        ns: 0,
        lessons: ['vm-concepts', 'hardware-virtualization'],
        active: ['p1', 'cpu0'],
      });
      ev.push({
        narration: 'vc.vm.ept',
        ns: 150,
        counts: { tlbMiss: 1 },
        lessons: ['hardware-virtualization', 'paging-translation'],
        message: {
          path: ['cpu0.tlb', 'cpu0.cache', 'bus', 'ram.pc'],
          label: '2D page walk (guest page tables + EPT)',
          kind: 'data',
        },
        // The guest's own PTE: an ordinary x86 entry whose frame number is guest-physical.
        pte: pte('0xffff888004a3c000 (guest VA)', '0x4a3c', 0x63, true),
        code: { 0: [{ listing: 'vmGuestC', marks: ['ring'] }] },
        active: ['ram.pc'],
      });
      ev.push({
        narration: 'vc.vm.exit',
        ns: 800,
        // The host kernel now runs on the host CR3: the guest's PTE is no longer being looked at.
        pte: null,
        lessons: ['trap-and-emulate', 'hardware-virtualization'],
        message: {
          path: ['cpu0', 'syscall'],
          label: 'VM exit (I/O instruction)',
          // not an interrupt or exception (that badge would say so): a control transfer, like VM entry
          kind: 'control',
        },
        cpus: { 0: { mode: 'kernel', running: 'run.vmm' } },
        regs: {
          0: {
            rip: ksym('vmx_vcpu_run', 112),
            rsp: kstack(VM_PCB.pid, 4),
            // The exit reason is read from a VMCS field, not a register; the guest's RAX is now saved
            // in the vcpu struct and the host's values are back.
            rax: '0x0',
            rdi: '0xffff88810c3a8000 (vcpu)',
            rsi: '0x0',
            rdx: '0x0',
            rflags: IF_OFF,
            cr3: undefined,
          },
        },
        code: {
          0: [
            { listing: 'vmGuestC', marks: ['outb'] },
            { listing: 'kvmHost', marks: ['vmexit'] },
          ],
        },
        stack: { 0: ['vmx_vcpu_run', ...KVM_RUN_STACK] },
      });
      ev.push({
        narration: 'vc.vm.handle',
        ns: 1_000,
        lessons: ['vm-concepts', 'trap-and-emulate'],
        message: {
          path: ['syscall', 'sched'],
          label: 'ioeventfd → wake QEMU I/O thread',
          kind: 'control',
        },
        regs: { 0: { rip: ksym('handle_io', 48), rsp: kstack(VM_PCB.pid, 6), rflags: IF_ON } },
        code: { 0: [{ listing: 'kvmHost', marks: ['handle'] }] },
        stack: { 0: ['handle_io', 'vmx_handle_exit', ...KVM_RUN_STACK] },
        cells: { 'ram.buf': { text: 'vc.cell.virtio', tone: 'ok' } },
      });
      ev.push({
        narration: 'vc.vm.enter',
        ns: 600,
        lessons: ['hardware-virtualization', 'dual-mode'],
        message: { path: ['syscall', 'p1'], label: 'VM entry (VMRESUME)', kind: 'control' },
        cpus: { 0: { mode: 'guest', running: 'run.p1' } },
        // `outw` is two bytes long, so the guest resumes right after it.
        regs: { 0: { ...VM_GUEST, rip: usym(GUEST_TEXT, 'vp_notify', 22) } },
        code: {
          0: [
            { listing: 'kvmHost', marks: ['vmenter'] },
            { listing: 'vmGuestC', marks: ['resume'] },
          ],
        },
        stack: {
          0: ['vp_notify', 'virtqueue_notify', 'virtio_queue_rq', 'blk_mq_dispatch_rq_list'],
        },
      });
    }

    ev.push({
      narration: 'vc.done',
      // back in user (or guest) code: the kernel's exit path is no longer what runs
      code: {
        0:
          variant === 'vm'
            ? [{ listing: 'vmGuestC', marks: ['resume'] }]
            : [{ listing: 'containerAppC', marks: ['open'] }],
      },
      ns: 0,
      lessons:
        variant === 'container'
          ? ['containers', 'sandboxing']
          : ['vm-concepts', 'hardware-virtualization'],
      active: ['p1'],
    });
    return ev;
  },
};
