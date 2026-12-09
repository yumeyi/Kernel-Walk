import { copyCacheMisses } from '../counting';
import { KERNEL_FRAMES, vm } from './memory';
import { EDITOR, NOBODY, fds } from './pcb';
import { viaBus } from '../components';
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
  kstack,
  ksym,
  userSaved,
  usym,
  SYSCALL_CALL,
} from './cpu';
import type { Cell, Frame, Scenario, ScenarioEvent } from '../engine';

const PAGE_ABSENT: Cell = { text: 'page.absent', tone: 'muted' };
const PAGE_LOADING: Cell = { text: 'cell.loading', tone: 'warn' };
/** DMA has written the data, but the page stays locked (not yet up to date) until the completion. */
const PAGE_FILLED: Cell = { text: 'page.filled', tone: 'warn' };
const PAGE_READY: Cell = { text: 'page.ready', tone: 'ok' };
const DISK_IDLE: Cell = { text: 'cell.idle', tone: 'muted' };
const DISK_BUSY: Cell = { text: 'cell.busy', tone: 'warn' };
const CAT = {
  pid: 2817,
  ppid: 2790,
  cr3: '0x10a3f000',
  fds: fds('/dev/pts/0', '3 → notes.txt (pos 0)'),
  vm: [
    vm('0x55d0c3a40000', '0x55d0c3a60000', 'r-x', '/usr/bin/cat'),
    vm('0x55d0c4a1e000', '0x55d0c4a3f000', 'rw-', '[heap]'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffd5e3a2000', '0x7ffd5e3c3000', 'rw-', '[stack] (buf is here)'),
  ],
};
const PAGE = { f: 'notes.txt #0' };
const framesWith = (page: Frame): Frame[] => [
  KERNEL_FRAMES,
  { pfn: '0x10a3f', use: 'frame.pt', params: { p: 'P1' }, tone: 'muted' },
  {
    pfn: '0x1f2a0',
    use: 'frame.anon',
    params: { p: 'P1', what: '[stack] buf' },
    tone: 'muted',
  } as const,
  page,
];

export type ReadFileVariant = 'miss' | 'hit';

const CAT_BIN = 0x55d0c3a40000n;
const BUF = '0x7ffd5e3c1000';
/** P1 inside the kernel, `depth` frames down its kernel stack. */
const inKernel = (fn: string, off: number, depth: number) => ({
  rip: ksym(fn, off),
  rsp: kstack(CAT.pid, depth),
  rflags: IF_ON,
});
const SYSCALL = ['ksys_read', 'do_syscall_64', 'entry_SYSCALL_64'];
const FILEMAP = ['filemap_read', 'ext4_file_read_iter', 'vfs_read', ...SYSCALL];
const SUBMIT = ['submit_bio', 'read_pages', 'page_cache_sync_ra', ...FILEMAP];
const NVME_IRQ = [
  'nvme_irq',
  '__handle_irq_event_percpu',
  'common_interrupt',
  'asm_common_interrupt',
];

/**
 * `read(fd, buf, 4096)` on a file whose first page is (miss) or is not (hit) missing from the
 * page cache. Single core: P2 runs on CPU 0 while P1 waits. Dual core: P2 keeps CPU 1 and CPU 0
 * idles until the completion interrupt (NVMe queues are per CPU, so it returns to CPU 0).
 */
export const readFile: Scenario<ReadFileVariant> = {
  id: 'read-file',
  title: 'scenario.read-file',
  variants: ['miss', 'hit'],
  variantLabel: (v) => (v === 'miss' ? 'variant.miss' : 'variant.hit'),
  observe: [
    { cmd: 'strace -e trace=openat,read cat notes.txt', desc: 'obs.rf.0' },
    { cmd: 'sync; echo 3 | sudo tee /proc/sys/vm/drop_caches', desc: 'obs.rf.1' },
    { cmd: 'grep nvme /proc/interrupts', desc: 'obs.rf.2' },
    { cmd: 'iostat -x 1', desc: 'obs.rf.3' },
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
      p1: { status: 'running', cpu: 0, label: 'prog.cat', ...CAT },
      p2:
        cores === 1
          ? { status: 'ready', cpu: 0, label: 'prog.editor', ...EDITOR }
          : { status: 'running', cpu: 1, label: 'prog.editor', ...EDITOR },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    labels: {},
    ptRegs: cores === 1 ? { p2: EDITOR_SAVED } : undefined,
    regs: [
      {
        rip: usym(CAT_BIN, 'main', 81),
        rsp: '0x7ffd5e3c0fd0',
        rax: '0x3',
        rdi: '0x3 (fd)',
        rsi: `${BUF} (buf)`,
        rdx: '0x1000 (4096)',
        rflags: IF_ON,
        cr2: '0x0',
      },
      ...(cores === 2 ? [EDITOR_REGS] : []),
    ],
    code: [[{ listing: 'catC', marks: ['read'] }], ...(cores === 2 ? [EDITOR_CODE] : [])],
    stack: [['main', '__libc_start_call_main'], ...(cores === 2 ? [EDITOR_STACK] : [])],
    frames: framesWith(
      variant === 'hit'
        ? { pfn: '0x3a5f1', use: 'frame.pageCache', params: PAGE, tone: 'ok' }
        : { pfn: '0x3a5f1', use: 'frame.free', tone: 'muted' },
    ),
    cells: {
      'ram.pc': variant === 'hit' ? PAGE_READY : PAGE_ABSENT,
      'ram.buf': { text: 'cell.bytes', params: { n: 0 }, tone: 'muted' },
      disk: DISK_IDLE,
    },
  }),
  script: ({ cores, variant }) => {
    const single = cores === 1;
    const ev: ScenarioEvent[] = [];

    ev.push({
      narration: variant === 'hit' ? 'rf.start.hit' : 'rf.start.miss',
      ns: 0,
      lessons: single ? ['process-states'] : ['process-states', 'multiprocessor-architecture'],
      active: ['p1', 'cpu0'],
    });
    ev.push({
      narration: 'rf.trap',
      ns: 100,
      lessons: ['system-call-path', 'dual-mode', 'syscall-parameters'],
      message: { path: ['p1', 'syscall'], label: 'syscall', kind: 'control' },
      cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
      // SYSCALL leaves the return address (after the instruction, inside glibc's read()) in RCX.
      ptRegs: { p1: userSaved(usym(LIBC, 'read', 7), '0x7ffd5e3c0fc8') },
      regs: {
        0: {
          rip: ksym('entry_SYSCALL_64', SYSCALL_CALL),
          rsp: kstack(CAT.pid),
          rax: '0x0 (SYS_read)',
          rflags: IF_OFF,
        },
      },
      code: {
        0: [
          { listing: 'readAsm', marks: ['nr', 'syscall'] },
          { listing: 'syscallEntry', marks: ['entry'] },
        ],
      },
      stack: { 0: ['entry_SYSCALL_64'] },
      active: ['cpu0'],
    });
    ev.push({
      narration: 'rf.vfs',
      regs: { 0: inKernel('vfs_read', 42, 3) },
      code: { 0: [{ listing: 'readKernel', marks: ['fd', 'vfs'] }] },
      stack: { 0: ['vfs_read', ...SYSCALL] },
      ns: 200,
      lessons: ['open-file-tables', 'vfs'],
      message: { path: ['syscall', 'vfs'], label: 'vfs_read()', kind: 'control' },
    });

    if (variant === 'miss') {
      ev.push({
        narration: 'rf.lookup.miss',
        regs: { 0: inKernel('filemap_read', 88, 5) },
        code: { 0: [{ listing: 'readKernel', marks: ['lookup', 'miss'] }] },
        stack: { 0: FILEMAP },
        ns: 150,
        lessons: ['fs-performance', 'fs-open-read-path'],
        message: { path: ['vfs', 'pcache'], label: 'filemap_read()', kind: 'control' },
        active: ['ram.pc'],
      });
      ev.push({
        narration: 'rf.submit',
        frames: framesWith({ pfn: '0x3a5f1', use: 'frame.locked', params: PAGE, tone: 'warn' }),
        regs: { 0: inKernel('submit_bio', 30, 8) },
        code: { 0: [{ listing: 'readKernel', marks: ['submit'] }] },
        stack: { 0: SUBMIT },
        ns: 800,
        lessons: ['inode', 'fs-open-read-path', 'kernel-io-subsystem'],
        message: { path: ['pcache', 'blk'], label: 'submit_bio()', kind: 'control' },
        cells: { 'ram.pc': PAGE_LOADING },
        active: ['ram.pc'],
      });
      ev.push({
        narration: 'rf.queue',
        regs: { 0: inKernel('nvme_queue_rq', 12, 11) },
        code: { 0: [{ listing: 'nvme', marks: ['cmd'] }] },
        stack: { 0: ['nvme_queue_rq', 'blk_mq_dispatch_rq_list', 'blk_mq_submit_bio', ...SUBMIT] },
        // nvme_sq_copy_cmd() writes the command into the SQ in RAM in this step
        queues: { 'nvme.sq': ['READ LBA 120000 ×8 → PFN 0x3a5f1'] },
        ns: 300,
        lessons: ['kernel-io-subsystem', 'disk-scheduling'],
        message: { path: ['blk', 'driver'], label: 'nvme_queue_rq()', kind: 'control' },
      });
      ev.push({
        narration: 'rf.doorbell',
        regs: { 0: inKernel('nvme_queue_rq', 188, 11) },
        code: { 0: [{ listing: 'nvme', marks: ['doorbell'] }] },
        ns: 200,
        counts: { diskIo: 1 },
        lessons: ['io-hardware', 'io-request-lifecycle'],
        message: {
          path: ['driver', 'cpu0', ...viaBus('cpu0', 'disk').slice(1)],
          label: 'MMIO write: SQ doorbell',
          kind: 'control',
        },
        cells: { disk: DISK_BUSY },
      });
      ev.push({
        narration: 'rf.sleep',
        regs: { 0: { ...inKernel('__schedule', 520, 9), rflags: IF_OFF } },
        code: { 0: [{ listing: 'readKernel', marks: ['sleep'] }] },
        stack: {
          0: ['__schedule', 'schedule', 'folio_wait_bit_common', 'folio_wait_locked', ...FILEMAP],
        },
        ns: 500,
        lessons: ['process-states', 'scheduling-queues'],
        message: { path: ['pcache', 'sched'], label: 'schedule()', kind: 'control' },
        procs: { p1: { status: 'waiting', waitOn: 'wait.page' } },
        cpus: { 0: { running: 'run.sched' } },
        active: ['p1', 'cpu0'],
      });
      if (single) {
        ev.push({
          narration: 'rf.switch',
          regs: { 0: EDITOR_REGS },
          code: { 0: EDITOR_CODE },
          stack: { 0: EDITOR_STACK },
          ns: 1_500,
          lessons: ['context-switch', 'scheduling-basics'],
          message: { path: ['sched', 'p2'], label: 'switch_to(P2)', kind: 'control' },
          procs: { p2: { status: 'running' } },
          cpus: { 0: { mode: 'user', running: 'run.p2' } },
          active: ['cpu0'],
        });
      } else {
        ev.push({
          narration: 'rf.idle',
          regs: { 0: IDLE_REGS },
          code: { 0: IDLE_CODE },
          stack: { 0: IDLE_STACK },
          ns: 500,
          lessons: ['multiprocessor-scheduling', 'scheduling-basics'],
          cpus: { 0: { mode: 'idle', running: 'run.idle' } },
          active: ['cpu0', 'cpu1', 'p2'],
        });
      }
      ev.push({
        narration: 'rf.flash',
        ns: 60_000,
        queues: { 'nvme.sq': [] },
        lessons: ['nvm-ssd'],
        active: ['disk'],
      });
      ev.push({
        narration: single ? 'rf.dma.1' : 'rf.dma.2',
        ns: 2_000,
        counts: { dmaBytes: 4_096 },
        lessons: ['io-methods', 'system-organization'],
        message: { path: viaBus('disk', 'ram.pc'), label: 'DMA write 4 KiB', kind: 'data' },
        cells: { 'ram.pc': PAGE_FILLED },
      });
      ev.push({
        narration: single ? 'rf.irq.1' : 'rf.irq.2',
        ns: 300,
        queues: { 'nvme.cq': ['CID 12 · status OK'] },
        counts: { interrupt: 1 },
        lessons: single
          ? ['io-methods', 'interrupts']
          : ['io-methods', 'interrupts', 'multiprocessor-architecture'],
        message: { path: viaBus('disk', 'cpu0'), label: 'MSI-X → local APIC', kind: 'interrupt' },
        cells: { disk: DISK_IDLE },
      });
      ev.push({
        narration: single ? 'rf.interrupt.1' : 'rf.interrupt.2',
        regs: { 0: inIrq(0, 'nvme_irq', 4, single ? EDITOR.pid : undefined) },
        code: {
          0: [
            { listing: 'irqEntry', marks: ['entry', 'call'] },
            { listing: 'nvme', marks: ['irq'] },
          ],
        },
        stack: { 0: NVME_IRQ },
        ns: 500,
        lessons: ['interrupts', 'dual-mode'],
        message: { path: ['cpu0', 'isr'], label: 'vector → handler (IDT)', kind: 'interrupt' },
        cpus: { 0: { mode: 'kernel', running: 'run.isr' } },
      });
      ev.push({
        narration: 'rf.wake',
        frames: framesWith({ pfn: '0x3a5f1', use: 'frame.pageCache', params: PAGE, tone: 'ok' }),
        regs: { 0: inIrq(0, 'folio_wake_bit', 40, single ? EDITOR.pid : undefined) },
        code: { 0: [{ listing: 'nvme', marks: ['wake'] }] },
        stack: {
          0: [
            'folio_wake_bit',
            'folio_end_read',
            'blk_mq_end_request',
            'nvme_poll_cq',
            ...NVME_IRQ,
          ],
        },
        ns: 1_000,
        queues: { 'nvme.cq': [] },
        lessons: ['io-request-lifecycle', 'scheduling-queues', 'process-states'],
        message: { path: ['isr', 'sched'], label: 'wake_up(P1)', kind: 'control' },
        cells: { 'ram.pc': PAGE_READY },
        procs: { p1: { status: 'ready', waitOn: undefined } },
        active: ['p1', 'ram.pc'],
      });
      ev.push({
        narration: single ? 'rf.back.1' : 'rf.back.2',
        regs: {
          0: {
            ...inKernel('folio_wait_bit_common', 310, 7),
            rax: '0x0',
            rdi: '0x3 (fd)',
            rsi: `${BUF} (buf)`,
            rdx: '0x1000 (4096)',
          },
        },
        code: { 0: [{ listing: 'readKernel', marks: ['sleep'] }] },
        stack: { 0: ['folio_wait_bit_common', 'folio_wait_locked', ...FILEMAP] },
        ns: 1_500,
        lessons: single
          ? ['context-switch', 'scheduling-basics']
          : ['multiprocessor-scheduling', 'scheduling-basics'],
        message: { path: ['sched', 'cpu0'], label: 'switch_to(P1)', kind: 'control' },
        procs: single
          ? { p1: { status: 'running' }, p2: { status: 'ready' } }
          : { p1: { status: 'running' } },
        cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
        active: ['p1'],
      });
    }

    if (variant === 'hit') {
      ev.push({
        narration: 'rf.lookup.hit',
        regs: { 0: inKernel('filemap_read', 88, 5) },
        code: { 0: [{ listing: 'readKernel', marks: ['lookup'] }] },
        stack: { 0: FILEMAP },
        ns: 150,
        lessons: ['fs-performance', 'fs-open-read-path'],
        message: { path: ['vfs', 'pcache'], label: 'filemap_read()', kind: 'control' },
        active: ['ram.pc'],
      });
    }

    ev.push({
      narration: 'rf.copy',
      cache: {
        0: [
          { addr: '0x3a5f1000 … +4 KiB', state: 'E', what: 'page cache (source)' },
          { addr: '0x1f2a0000 … +4 KiB', state: 'M', what: 'buf (destination)' },
        ],
      },
      regs: {
        0: {
          ...inKernel('rep_movs_alternative', 12, 8),
          rdi: `${BUF} (dst: buf)`,
          rsi: '0xffff88803a5f1000 (src: page, direct map of PFN 0x3a5f1)',
          rdx: '0x1000 (4096)',
        },
      },
      code: { 0: [{ listing: 'readKernel', marks: ['copy', 'done'] }] },
      stack: { 0: ['rep_movs_alternative', '_copy_to_iter', 'copy_folio_to_iter', ...FILEMAP] },
      ns: 500,
      procs: { p1: { fds: fds('/dev/pts/0', '3 → notes.txt (pos 4096)') } },
      // 4 KiB in 64-byte lines: 64 misses reading the page-cache page and 64 allocating buf's lines
      counts: { copyBytes: 4_096, cacheMiss: copyCacheMisses(4_096) },
      lessons: ['storage-hierarchy', 'fs-open-read-path'],
      message: {
        path: ['ram.pc', 'bus', 'cpu0', 'bus', 'ram.buf'],
        label: 'copy_to_user() 4 KiB',
        kind: 'data',
      },
      cells: { 'ram.buf': { text: 'cell.bytes', params: { n: 4096 }, tone: 'ok' } },
    });
    ev.push({
      narration: 'rf.return',
      regs: {
        0: {
          rip: usym(LIBC, 'read', 7),
          rsp: '0x7ffd5e3c0fc8',
          rax: '0x1000 (returns 4096)',
          rdi: '0x3 (fd)',
          rsi: `${BUF} (buf)`,
          rdx: '0x1000 (4096)',
          rflags: IF_ON,
        },
      },
      code: {
        0: [
          { listing: 'syscallEntry', marks: ['exit'] },
          { listing: 'readAsm', marks: ['ret'] },
          { listing: 'catC', marks: ['after'] },
        ],
      },
      stack: { 0: ['read', 'main', '__libc_start_call_main'] },
      ns: 100,
      lessons: ['system-call-path', 'dual-mode'],
      message: { path: ['syscall', 'p1'], label: 'sysret: return 4096', kind: 'control' },
      cpus: { 0: { mode: 'user', running: 'run.p1' } },
      active: ['cpu0'],
    });
    ev.push({
      narration: variant === 'hit' ? 'rf.done.hit' : single ? 'rf.done.miss.1' : 'rf.done.miss.2',
      ns: 0,
      lessons: variant === 'hit' ? ['fs-performance'] : ['io-request-lifecycle'],
      active: ['p1', 'ram.buf'],
    });
    return ev;
  },
};
