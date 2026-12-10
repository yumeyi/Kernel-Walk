import { copyCacheMisses } from '../counting';
import { KERNEL_FRAMES, vm } from './memory';
import { EDITOR, NOBODY } from './pcb';
import {
  EDITOR_CODE,
  EDITOR_REGS,
  EDITOR_SAVED,
  EDITOR_STACK,
  IDLE_CODE,
  IDLE_REGS,
  IDLE_STACK,
  IF_OFF,
  IF_ON,
  LIBC,
  inIrq,
  irqRsp,
  kstack,
  ksym,
  userSaved,
  usym,
  SYSCALL_CALL,
} from './cpu';
import { viaBus } from '../components';
import type { Scenario, ScenarioEvent } from '../engine';

export type NetVariant = 'blocking' | 'ready';

const BIN = 0x5581b2000000n;
const BUF = '0x7ffe2144a000';
const SRV = {
  pid: 4820,
  ppid: 1,
  cr3: '0x16c40000',
  fds: [
    '0 → /dev/null',
    '1 → /var/log/http.log',
    '2 → /var/log/http.log',
    '3 → socket:[77101] (listening, TCP :8080)',
    '4 → socket:[77102] (connection)',
  ],
  vm: [
    vm('0x5581b2000000', '0x5581b2080000', 'r-x', '/usr/sbin/http-server'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffe21430000', '0x7ffe21451000', 'rw-', '[stack] (recv buf)'),
  ],
};
/** recvfrom() returns into glibc's recv(), right after its `syscall` instruction. */
const RECV_RET = userSaved(usym(LIBC, 'recv', 30), '0x7ffe21449f58');

const USER_RECV = {
  rip: usym(BIN, 'handle_conn', 32),
  rsp: '0x7ffe21449f80',
  rax: '0x4 (from accept)',
  rdi: '0x4 (connfd)',
  rsi: `${BUF} (buf)`,
  rdx: '0x1000 (4096)',
  rflags: IF_ON,
  cr2: '0x0',
};
/**
 * The `struct msghdr` that __sys_recvfrom() builds on the server's kernel stack; its `msg_iter`
 * (16 bytes in, after msg_name and msg_namelen) describes the user buffer.
 */
const MSG_ITER = kstack(SRV.pid, 2);
const MSG = `0x${(BigInt(MSG_ITER) - 0x10n).toString(16)}`;
const NIC_IRQ_STACK = [
  'nic_msix_irq',
  '__handle_irq_event_percpu',
  'common_interrupt',
  'asm_common_interrupt',
];

export const networkPacket: Scenario<NetVariant> = {
  id: 'network-packet',
  title: 'scenario.network-packet',
  variants: ['blocking', 'ready'],
  variantLabel: (v) => (v === 'blocking' ? 'variant.blocking' : 'variant.ready'),
  observe: [
    { cmd: 'strace -T -e trace=recvfrom ./server', desc: 'np.obs.0' },
    { cmd: 'ss -tni', desc: 'np.obs.1' },
    { cmd: 'grep -iE "eth|enp" /proc/interrupts', desc: 'np.obs.2' },
    { cmd: 'sudo tcpdump -i any port 8080', desc: 'np.obs.3' },
  ],
  initial: ({ cores, variant }) => ({
    cores,
    cpus:
      cores === 1
        ? [{ mode: 'user', running: 'run.p1' }]
        : [
            { mode: 'user', running: 'run.p1' },
            { mode: 'user', running: 'run.p2' },
          ],
    procs: {
      p1: { status: 'running', cpu: 0, label: 'np.prog.srv', ...SRV },
      p2:
        cores === 1
          ? { status: 'ready', cpu: 0, label: 'prog.editor', ...EDITOR }
          : { status: 'running', cpu: 1, label: 'prog.editor', ...EDITOR },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    labels: {
      vfs: 'np.lbl.net',
      pcache: 'np.lbl.rxq',
      driver: 'np.lbl.nicdrv',
      'ram.pc': 'np.ram.rx',
    },
    cells: {
      'ram.pc':
        variant === 'ready'
          ? { text: 'np.cell.ready', tone: 'ok' }
          : { text: 'np.cell.empty', tone: 'muted' },
      'ram.buf': { text: 'cell.bytes', params: { n: 0 }, tone: 'muted' },
      nic: { text: 'cell.idle', tone: 'muted' },
    },
    ptRegs: cores === 1 ? { p2: EDITOR_SAVED } : undefined,
    regs: cores === 1 ? [USER_RECV] : [USER_RECV, EDITOR_REGS],
    code: [[{ listing: 'sockServerC', marks: ['recv'] }], ...(cores === 2 ? [EDITOR_CODE] : [])],
    stack: [['handle_conn', 'main'], ...(cores === 2 ? [EDITOR_STACK] : [])],
    frames: [
      KERNEL_FRAMES,
      { pfn: '0x16c40', use: 'frame.pt', params: { p: 'P1 server' }, tone: 'muted' },
      { pfn: '0x2a880', use: 'frame.slab', params: { what: 'sk_buff ring' }, tone: 'accent' },
    ],
  }),
  script: ({ cores, variant }) => {
    const single = cores === 1;
    const ev: ScenarioEvent[] = [];

    ev.push({
      narration: variant === 'blocking' ? 'np.start.blk' : 'np.start.rdy',
      ns: 0,
      lessons: ['sockets', 'process-states'],
      active: ['p1', 'cpu0'],
    });
    ev.push({
      narration: 'np.trap',
      ns: 100,
      lessons: ['system-call-path', 'dual-mode'],
      message: { path: ['p1', 'syscall'], label: 'syscall (recvfrom)', kind: 'control' },
      cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
      ptRegs: { p1: RECV_RET },
      regs: {
        0: {
          rip: ksym('entry_SYSCALL_64', SYSCALL_CALL),
          rsp: kstack(SRV.pid),
          rax: '0x2d (SYS_recvfrom)',
          rflags: IF_OFF,
        },
      },
      code: { 0: [{ listing: 'syscallEntry', marks: ['entry'] }] },
      stack: { 0: ['entry_SYSCALL_64'] },
      active: ['cpu0'],
    });

    if (variant === 'blocking') {
      ev.push({
        narration: 'np.check.empty',
        ns: 200,
        lessons: ['sockets', 'kernel-io-subsystem'],
        message: { path: ['syscall', 'vfs', 'pcache'], label: 'tcp_recvmsg()', kind: 'control' },
        regs: { 0: { rip: ksym('tcp_recvmsg', 36), rsp: kstack(SRV.pid, 3), rflags: IF_ON } },
        code: { 0: [{ listing: 'netKernel', marks: ['empty', 'wait'] }] },
        stack: { 0: ['tcp_recvmsg', 'inet_recvmsg', 'sock_recvmsg', 'do_syscall_64'] },
      });
      ev.push({
        narration: single ? 'np.sleep.1' : 'np.sleep.2',
        ns: 1_200,
        lessons: ['process-states', 'scheduling-queues', 'context-switch'],
        message: single
          ? { path: ['pcache', 'sched', 'p2'], label: 'schedule() → P2', kind: 'control' }
          : { path: ['pcache', 'sched'], label: 'schedule() → idle', kind: 'control' },
        procs: single
          ? { p1: { status: 'waiting', waitOn: 'np.wait.sock' }, p2: { status: 'running' } }
          : { p1: { status: 'waiting', waitOn: 'np.wait.sock' } },
        cpus: single
          ? { 0: { mode: 'user', running: 'run.p2' } }
          : { 0: { mode: 'idle', running: 'run.idle' } },
        regs: { 0: single ? EDITOR_REGS : IDLE_REGS },
        code: { 0: single ? EDITOR_CODE : IDLE_CODE },
        stack: { 0: single ? EDITOR_STACK : IDLE_STACK },
      });
      ev.push({
        narration: 'np.dma',
        ns: 25_000,
        counts: { dmaBytes: 1514 },
        lessons: ['io-methods', 'io-hardware', 'system-organization'],
        message: { path: viaBus('nic', 'ram.pc'), label: 'DMA write 1514 B', kind: 'data' },
        cells: {
          nic: { text: 'np.cell.pkt', tone: 'accent' },
          'ram.pc': { text: 'np.cell.pkt', tone: 'warn' },
        },
      });
      ev.push({
        narration: 'np.irq',
        ns: 300,
        counts: { interrupt: 1 },
        lessons: ['interrupts', 'io-methods'],
        message: { path: viaBus('nic', 'cpu0'), label: 'MSI-X → local APIC', kind: 'interrupt' },
        cells: { nic: { text: 'cell.idle', tone: 'muted' } },
      });
      ev.push({
        narration: 'np.napi',
        ns: 600, // entry + napi_schedule(): far less than the softirq's IP/TCP work below
        lessons: ['interrupts', 'kernel-io-subsystem'],
        message: { path: ['cpu0', 'isr', 'driver'], label: 'nic_msix_irq()', kind: 'interrupt' },
        cpus: { 0: { mode: 'kernel', running: 'run.isr' } },
        regs: { 0: inIrq(0, 'nic_msix_irq', 12, single ? EDITOR.pid : undefined) },
        code: {
          0: [
            { listing: 'irqEntry', marks: ['entry', 'call'] },
            { listing: 'netKernel', marks: ['irq'] },
          ],
        },
        stack: { 0: NIC_IRQ_STACK },
      });
      ev.push({
        narration: 'np.wake',
        ns: 1_500,
        lessons: ['scheduling-queues', 'io-request-lifecycle'],
        message: {
          path: ['vfs', 'pcache', 'sched'],
          label: 'sk_data_ready → wake_up',
          kind: 'control',
        },
        procs: { p1: { status: 'ready', waitOn: undefined } },
        cells: { 'ram.pc': { text: 'np.cell.ready', tone: 'ok' } },
        // NAPI polling runs as a softirq on the way out of the interrupt, with interrupts enabled.
        cpus: { 0: { running: 'run.softirq' } },
        regs: {
          0: {
            rip: ksym('tcp_rcv_established', 80),
            rsp: irqRsp(0, single ? EDITOR.pid : undefined),
            rflags: IF_ON,
          },
        },
        code: { 0: [{ listing: 'netKernel', marks: ['wake'] }] },
        stack: {
          0: [
            'tcp_rcv_established',
            'tcp_v4_rcv',
            'ip_local_deliver',
            'ip_rcv',
            '__netif_receive_skb',
            'napi_gro_receive',
            'nic_napi_poll',
            'net_rx_action',
            'handle_softirqs',
            'irq_exit_rcu',
            'common_interrupt',
          ],
        },
        active: ['p1'],
      });
      ev.push({
        // One core: P2 was running in user mode when the softirq woke the server (Fix13).
        narration: single ? 'np.resume.1' : 'np.resume.2',
        ns: 1_200,
        lessons: ['context-switch', 'scheduling-basics'],
        message: { path: ['sched', 'cpu0'], label: 'switch_to(P1)', kind: 'control' },
        procs: single
          ? { p1: { status: 'running' }, p2: { status: 'ready' } }
          : { p1: { status: 'running' } },
        cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
        regs: {
          0: {
            rip: ksym('tcp_recvmsg', 120),
            rsp: kstack(SRV.pid, 3),
            rax: '0x0',
            rdi: '0xffff8881092c0000 (sk)',
            // tcp_recvmsg(sk, msg, len): msg is the kernel's struct msghdr on this stack, not buf
            rsi: `${MSG} (msg)`,
            rdx: '0x1000 (4096)',
            rflags: IF_ON,
          },
        },
        code: { 0: [{ listing: 'netKernel', marks: ['copy'] }] },
        stack: { 0: ['tcp_recvmsg', 'inet_recvmsg', 'sock_recvmsg', 'do_syscall_64'] },
      });
    } else {
      ev.push({
        narration: 'np.check.ready',
        ns: 180,
        lessons: ['sockets', 'kernel-io-subsystem'],
        message: { path: ['syscall', 'vfs', 'pcache'], label: 'skb found in RX', kind: 'control' },
        regs: { 0: { rip: ksym('tcp_recvmsg', 90), rsp: kstack(SRV.pid, 3), rflags: IF_ON } },
        code: { 0: [{ listing: 'netKernel', marks: ['empty'] }] },
        stack: { 0: ['tcp_recvmsg', 'inet_recvmsg', 'sock_recvmsg', 'do_syscall_64'] },
      });
    }

    ev.push({
      narration: 'np.copy',
      ns: 450,
      // 1460 B in 64-byte lines: 23 misses reading the skb data and 23 allocating buf's lines
      // (copyCacheMisses, see counting.ts), as rf.copy counts its 4 KiB copy
      counts: { copyBytes: 1460, cacheMiss: copyCacheMisses(1460) },
      cache: {
        0: [
          { addr: '0x2a880840 … +1460 B', state: 'E', what: 'skb data (source)' },
          { addr: '0x1d3b2000 … +1460 B', state: 'M', what: 'buf (destination)' },
        ],
      },
      lessons: ['storage-hierarchy', 'io-request-lifecycle'],
      message: {
        path: ['ram.pc', 'bus', 'cpu0', 'bus', 'ram.buf'],
        label: 'copy_to_user() 1460 B',
        kind: 'data',
      },
      regs: {
        0: {
          rip: ksym('skb_copy_datagram_iter', 48),
          rsp: kstack(SRV.pid, 4),
          rax: '0x0',
          rdi: '0xffff888102a88000 (skb)',
          // skb_copy_datagram_iter(skb, offset, to, len) with to = &msg->msg_iter; the length (1460) is in RCX
          rsi: '0x0 (offset)',
          rdx: `${MSG_ITER} (to: msg_iter)`,
          rflags: IF_ON,
        },
      },
      code: { 0: [{ listing: 'netKernel', marks: ['copy', 'done'] }] },
      stack: {
        0: [
          'skb_copy_datagram_iter',
          'tcp_recvmsg',
          'inet_recvmsg',
          'sock_recvmsg',
          'do_syscall_64',
        ],
      },
      cells: {
        'ram.pc': { text: 'np.cell.empty', tone: 'muted' },
        'ram.buf': { text: 'cell.bytes', params: { n: 1460 }, tone: 'ok' },
      },
    });
    ev.push({
      narration: 'np.ret',
      ns: 100,
      lessons: ['system-call-path', 'dual-mode'],
      message: { path: ['syscall', 'p1'], label: 'sysret: return 1460', kind: 'control' },
      cpus: { 0: { mode: 'user', running: 'run.p1' } },
      regs: {
        0: { ...USER_RECV, ...RECV_RET, rax: '0x5b4 (1460)' },
      },
      code: {
        0: [
          { listing: 'syscallEntry', marks: ['exit'] },
          { listing: 'sockServerC', marks: ['after'] },
        ],
      },
      stack: { 0: ['recv', 'handle_conn', 'main'] },
    });
    ev.push({
      narration: 'np.done',
      ns: 0,
      lessons: ['sockets'],
      active: ['p1', 'ram.buf'],
    });
    return ev;
  },
};
