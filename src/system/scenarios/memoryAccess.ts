import { KERNEL_FRAMES, notPresent, pte, vm } from './memory';
import { BROWSER, EDITOR, NOBODY } from './pcb';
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
  inIrq,
  kstack,
  ksym,
  usym,
} from './cpu';
import { viaBus } from '../components';
import type { Cell, Frame, Scenario, ScenarioEvent, TlbEntry, VmRegion } from '../engine';

export type MemoryAccessVariant = 'tlbHit' | 'tlbMiss' | 'fault';

const BIN = 0x5629f1000000n;
/** The page of the loaded address 0x7f3a1c2a1008: page-table and TLB entries describe whole pages. */
const VA_PAGE = '0x7f3a1c2a1000';
const vmWith = (counters: VmRegion['resident']): VmRegion[] => [
  vm('0x5629f1000000', '0x5629f2c00000', 'r-x', 'browser'),
  vm('0x5629f3e00000', '0x5629f9a00000', 'rw-', '[heap]', 'partial'),
  vm('0x7f3a1c200000', '0x7f3a1c400000', 'rw-', 'counters (mmap)', counters),
  vm('0x7ffe99fe2000', '0x7ffe9a023000', 'rw-', '[stack]'),
];
// the page holding the current RIP (read_counter) must be in the TLB
const TEXT_TLB: TlbEntry = { vpn: '0x5629f1014', pfn: '0x1c044', pcid: 3, what: 'browser .text' };
const OLD_TLB: TlbEntry = { vpn: '0x7f3a1c2a1', pfn: '0x2a5', pcid: 3, what: 'counters' };
const NEW_TLB: TlbEntry = { vpn: '0x7f3a1c2a1', pfn: '0x3c1', pcid: 3, what: 'counters' };
// The walk starts in the top-level table at CR3 (0x13f55000). The upper levels (PML4E, PDPTE, PDE)
// are shared by all accesses and held in the paging-structure caches (Intel SDM Vol. 3A §4.10.3), so
// the line that misses for a new page is the last-level one: VA's PT index 0xa1 → PTE at +0x508 in
// the page-table page 0x13f58, in the 64-byte cache line at +0x500 (Fix10 L-memory-access-02).
const PT_LINE = {
  addr: '0x13f58500',
  state: 'E' as const,
  what: 'PTE line (last level; upper levels hit in the paging-structure caches)',
};
/** The same line once the kernel has written the new PTE into it (write-back cache: E → M). */
const PT_LINE_WRITTEN = { ...PT_LINE, state: 'M' as const };
const framesWith = (data: Frame): Frame[] => [
  KERNEL_FRAMES,
  { pfn: '0x13f58', use: 'frame.pt', params: { p: 'P1' }, tone: 'muted' },
  data,
];
const P1_PAGE = { p: 'P1', what: 'counters page' };
const USER = {
  rip: usym(BIN, 'read_counter', 8),
  rsp: '0x7ffe9a01b5e0',
  rax: '0x0',
  rdi: '0x7f3a1c2a1008 (p)',
  rsi: '0x0',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
/**
 * After the load: RAX holds the value and RIP points at the next instruction (`mov rax, [rdi]`
 * is 48 8b 07, three bytes: +8 → +11).
 */
const LOADED = { rip: usym(BIN, 'read_counter', 11), rax: '0x2a (42)' };
const LOAD_CODE = [
  { listing: 'loadC', marks: ['load'] },
  { listing: 'loadAsm', marks: ['load'] },
] as const;
const FAULT_STACK = [
  'do_swap_page',
  '__handle_mm_fault',
  'handle_mm_fault',
  'do_user_addr_fault',
  'exc_page_fault',
  'asm_exc_page_fault',
];
const NVME_IRQ = [
  'nvme_irq',
  '__handle_irq_event_percpu',
  'common_interrupt',
  'asm_common_interrupt',
];

const PTE_OLD: Cell = { text: 'cell.pte', params: { f: '0x2a5' }, tone: 'ok' };
const VALUE: Cell = { text: 'cell.value', params: { v: 42 }, tone: 'ok' };

/**
 * One load instruction, `mov rax, [0x7f3a1c2a1008]`: TLB hit + cache hit; TLB miss + page walk +
 * cache miss; or a page fault on a page that was swapped out (read back from the SSD by DMA).
 */
/** CR2 keeps the last faulting address until the next page fault, across task switches. */
const FAULT_CR2 = '0x7f3a1c2a1008';

export const memoryAccess: Scenario<MemoryAccessVariant> = {
  id: 'memory-access',
  title: 'scenario.memory-access',
  variants: ['tlbHit', 'tlbMiss', 'fault'],
  variantLabel: (v) => `variant.${v}` as const,
  observe: [
    { cmd: 'perf stat -e dTLB-load-misses,cache-misses,page-faults ./prog', desc: 'obs.mem.0' },
    { cmd: 'grep -E "VmRSS|VmSwap" /proc/<pid>/status', desc: 'obs.mem.1' },
    { cmd: 'vmstat 1', desc: 'obs.mem.2' },
    { cmd: 'lscpu | grep -i cache', desc: 'obs.mem.3' },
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
      p1: {
        status: 'running',
        cpu: 0,
        label: 'prog.browser',
        ...BROWSER,
        vm: vmWith(variant === 'fault' ? 'swapped' : 'yes'),
      },
      p2:
        cores === 1
          ? { status: 'ready', cpu: 0, label: 'prog.editor', ...EDITOR }
          : { status: 'running', cpu: 1, label: 'prog.editor', ...EDITOR },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    ptRegs: cores === 1 ? { p2: EDITOR_SAVED } : undefined,
    regs: cores === 1 ? [USER] : [USER, EDITOR_REGS],
    code: cores === 1 ? [LOAD_CODE] : [LOAD_CODE, EDITOR_CODE],
    stack: cores === 1 ? [['read_counter', 'main']] : [['read_counter', 'main'], EDITOR_STACK],
    tlb:
      cores === 1
        ? [variant === 'tlbHit' ? [TEXT_TLB, OLD_TLB] : [TEXT_TLB]]
        : [variant === 'tlbHit' ? [TEXT_TLB, OLD_TLB] : [TEXT_TLB], []],
    cache:
      cores === 1
        ? [variant === 'tlbHit' ? [{ addr: '0x2a5000', state: 'E', what: 'counters line' }] : []]
        : [
            variant === 'tlbHit' ? [{ addr: '0x2a5000', state: 'E', what: 'counters line' }] : [],
            [],
          ],
    frames: framesWith(
      variant === 'fault'
        ? { pfn: '0x3c1', use: 'frame.free', tone: 'muted' }
        : { pfn: '0x2a5', use: 'frame.anon', params: P1_PAGE, tone: 'ok' },
    ),
    labels: {
      isr: 'lbl.fault',
      'ram.kernel': 'lbl.ram.kernel',
      'ram.pc': 'lbl.ram.pt',
      'ram.buf': 'lbl.ram.data',
    },
    cells: {
      'ram.pc': variant === 'fault' ? { text: 'cell.swapped', tone: 'warn' } : PTE_OLD,
      'ram.buf': variant === 'fault' ? { text: 'cell.empty', tone: 'muted' } : VALUE,
      disk: { text: 'cell.idle', tone: 'muted' },
    },
  }),
  script: ({ cores, variant }) => {
    const single = cores === 1;
    const ev: ScenarioEvent[] = [];
    ev.push({
      narration: 'mem.start',
      ns: 0,
      lessons: ['paging-translation', 'process-memory-layout'],
      active: ['p1', 'cpu0'],
    });
    if (variant === 'tlbHit') {
      ev.push({
        narration: 'mem.tlbHit',
        code: { 0: [LOAD_CODE[1], { listing: 'mmu', marks: ['tlb', 'hit'] }] },
        ns: 0.3,
        lessons: ['tlb', 'paging-translation'],
        message: { path: ['cpu0', 'cpu0.tlb'], label: 'VA 0x7f3a1c2a1008', kind: 'control' },
      });
      ev.push({
        narration: 'mem.cacheHit',
        regs: { 0: LOADED },
        code: { 0: [{ listing: 'loadAsm', marks: ['load', 'next'] }] },
        ns: 1,
        lessons: ['storage-hierarchy'],
        message: {
          path: ['cpu0.tlb', 'cpu0.cache', 'cpu0'],
          label: 'PA 0x2a5008 → rax',
          kind: 'data',
        },
      });
      ev.push({
        narration: 'mem.done.hit',
        ns: 0,
        // the effective-access-time lesson is about page faults: it links to the fault variant
        lessons: ['tlb'],
        active: ['cpu0'],
      });
      return ev;
    }
    ev.push({
      narration: 'mem.tlbMiss',
      code: { 0: [LOAD_CODE[1], { listing: 'mmu', marks: ['tlb'] }] },
      ns: 0.3,
      counts: { tlbMiss: 1 },
      lessons: ['tlb', 'paging-translation'],
      message: { path: ['cpu0', 'cpu0.tlb'], label: 'VA 0x7f3a1c2a1008', kind: 'control' },
    });
    ev.push({
      narration: 'mem.walk',
      pte:
        variant === 'fault'
          ? notPresent(VA_PAGE, 'swap entry: type 0, offset 0x2f1c')
          : pte(VA_PAGE, '0x2a5', 0x67, true),
      cache: { 0: [PT_LINE] },
      code: { 0: [{ listing: 'mmu', marks: ['walk'] }] },
      ns: 60,
      // the line holding the PTE (last level) comes from RAM: PT_LINE, the one line shown in the cache
      counts: { cacheMiss: 1 },
      lessons: ['hierarchical-paging', 'paging-translation'],
      message: {
        path: ['cpu0.tlb', 'cpu0.cache', 'bus', 'ram.pc'],
        label: 'page walk: 4 levels',
        kind: 'control',
      },
      cpus: { 0: { running: 'run.walk' } },
    });
    if (variant === 'tlbMiss') {
      ev.push({
        narration: 'mem.fill',
        tlb: { 0: [TEXT_TLB, OLD_TLB] },
        code: { 0: [{ listing: 'mmu', marks: ['check', 'fill'] }] },
        ns: 1,
        lessons: ['tlb', 'paging-translation'],
        message: {
          path: ['ram.pc', 'bus', 'cpu0.cache', 'cpu0.tlb'],
          label: 'PTE → TLB',
          kind: 'data',
        },
        cpus: { 0: { running: 'run.p1' } },
      });
      ev.push({
        narration: 'mem.cacheMiss',
        // translation is done: the load itself now waits for its data line
        code: { 0: [{ listing: 'loadAsm', marks: ['load'] }] },
        ns: 2,
        counts: { cacheMiss: 1 },
        lessons: ['storage-hierarchy'],
        message: {
          path: ['cpu0.cache', 'bus', 'ram.buf'],
          label: 'read line 0x2a5000',
          kind: 'control',
        },
      });
      ev.push({
        narration: 'mem.line',
        cache: { 0: [PT_LINE, { addr: '0x2a5000', state: 'E', what: 'counters line' }] },
        regs: { 0: LOADED },
        code: { 0: [{ listing: 'loadAsm', marks: ['load', 'next'] }] },
        ns: 80,
        lessons: ['storage-hierarchy'],
        message: {
          path: ['ram.buf', 'bus', 'cpu0.cache', 'cpu0'],
          label: '64 B line → rax',
          kind: 'data',
        },
      });
      ev.push({
        narration: 'mem.done.miss',
        ns: 0,
        // the effective-access-time lesson is about page faults: it links to the fault variant
        lessons: ['tlb'],
        active: ['cpu0'],
      });
      return ev;
    }
    // Page fault: the PTE is not present because the page was swapped out.
    ev.push({
      narration: 'mem.notPresent',
      regs: {
        0: {
          rip: ksym('exc_page_fault'),
          rsp: kstack(BROWSER.pid),
          // exc_page_fault(regs, error_code): pt_regs sits just above the return address; the error
          // code 0x4 is "user mode, read, page not present"
          rdi: `0x${(BigInt(kstack(BROWSER.pid)) + 8n).toString(16)} (regs)`,
          rsi: '0x4 (error code)',
          rflags: IF_OFF,
          cr2: '0x7f3a1c2a1008 (faulting address)',
        },
      },
      code: {
        0: [
          { listing: 'mmu', marks: ['check', 'fault'] },
          { listing: 'faultKernel', marks: ['entry'] },
        ],
      },
      stack: { 0: ['exc_page_fault', 'asm_exc_page_fault'] },
      ns: 500,
      counts: { exception: 1 },
      lessons: ['demand-paging', 'interrupts'],
      message: { path: ['cpu0', 'isr'], label: '#PF, CR2 = 0x7f3a1c2a1008', kind: 'interrupt' },
      cpus: { 0: { mode: 'kernel', running: 'run.fault' } },
      active: ['cpu0.tlb', 'ram.pc'],
    });
    ev.push({
      narration: 'mem.check',
      frames: framesWith({
        pfn: '0x3c1',
        use: 'frame.locked',
        params: { f: 'P1 page (swap-in)' },
        tone: 'warn',
      }),
      regs: { 0: { rip: ksym('do_swap_page', 210), rsp: kstack(BROWSER.pid, 6), rflags: IF_ON } },
      code: { 0: [{ listing: 'faultKernel', marks: ['check', 'read'] }] },
      stack: { 0: FAULT_STACK },
      ns: 3_000,
      queues: { 'nvme.sq': ['READ swap slot 0x2f1c → PFN 0x3c1'] },
      counts: { diskIo: 1 },
      lessons: ['swap-space', 'page-replacement', 'demand-paging'],
      message: {
        path: ['isr', 'driver', 'cpu0', ...viaBus('cpu0', 'disk').slice(1)],
        label: 'read swap slot',
        kind: 'control',
      },
      cells: {
        disk: { text: 'cell.busy', tone: 'warn' },
        'ram.buf': { text: 'cell.loading', tone: 'warn' },
      },
      active: ['ram.buf'],
    });
    if (single) {
      ev.push({
        narration: 'mem.sleep.1',
        pte: null,
        regs: { 0: { ...EDITOR_REGS, cr2: FAULT_CR2 } },
        code: { 0: EDITOR_CODE },
        stack: { 0: EDITOR_STACK },
        ns: 1_500,
        lessons: ['process-states', 'context-switch'],
        message: { path: ['sched', 'p2'], label: 'switch_to(P2)', kind: 'control' },
        procs: { p1: { status: 'waiting', waitOn: 'wait.swap' }, p2: { status: 'running' } },
        cpus: { 0: { mode: 'user', running: 'run.p2' } },
      });
    } else {
      ev.push({
        narration: 'mem.sleep.2',
        pte: null,
        regs: { 0: { ...IDLE_REGS, cr2: FAULT_CR2 } },
        code: { 0: IDLE_CODE },
        stack: { 0: IDLE_STACK },
        ns: 1_500,
        lessons: ['process-states', 'multiprocessor-scheduling'],
        procs: { p1: { status: 'waiting', waitOn: 'wait.swap' } },
        cpus: { 0: { mode: 'idle', running: 'run.idle' } },
        active: ['p1', 'cpu0'],
      });
    }
    ev.push({
      narration: 'mem.dma',
      ns: 50_000,
      queues: { 'nvme.sq': [], 'nvme.cq': ['CID 7 · status OK'] },
      counts: { dmaBytes: 4_096 },
      lessons: ['io-methods'],
      message: { path: viaBus('disk', 'ram.buf'), label: 'DMA write 4 KiB', kind: 'data' },
      cells: { 'ram.buf': VALUE },
    });
    ev.push({
      narration: 'mem.irq',
      frames: framesWith({ pfn: '0x3c1', use: 'frame.anon', params: P1_PAGE, tone: 'ok' }),
      regs: { 0: inIrq(0, 'nvme_irq', 4, single ? EDITOR.pid : undefined) },
      code: {
        0: [
          { listing: 'irqEntry', marks: ['entry', 'call'] },
          { listing: 'nvme', marks: ['irq', 'wake'] },
        ],
      },
      stack: { 0: NVME_IRQ },
      ns: 1_000,
      queues: { 'nvme.cq': [] },
      counts: { interrupt: 1 },
      lessons: ['interrupts', 'io-request-lifecycle'],
      message: {
        path: ['disk', 'bus', 'cpu0', 'driver'],
        label: 'MSI-X',
        kind: 'interrupt',
      },
      procs: { p1: { status: 'ready', waitOn: undefined } },
      cpus: { 0: { mode: 'kernel', running: 'run.isr' } },
      cells: { disk: { text: 'cell.idle', tone: 'muted' } },
      active: ['p1'],
    });
    ev.push({
      narration: single ? 'mem.update.1' : 'mem.update.2',
      // Linux 6.11+: an exclusive anonymous page is mapped writable even on a read fault (RW set,
      // not dirty: 0x27); 6.10 and earlier map it read-only until a write fault (Fix10 L-memory-access-01)
      pte: pte(VA_PAGE, '0x3c1', 0x27, true),
      // set_pte_at() writes the entry through the cache: its line is now modified
      cache: { 0: [PT_LINE_WRITTEN] },
      procs: single
        ? { p1: { status: 'running', vm: vmWith('yes') }, p2: { status: 'ready' } }
        : { p1: { status: 'running', vm: vmWith('yes') } },
      regs: {
        0: {
          rip: ksym('do_swap_page', 640),
          rsp: kstack(BROWSER.pid, 6),
          rax: '0x0',
          rdi: '0x7f3a1c2a1008 (va)',
          rsi: '0x3c1 (pfn)',
          rdx: '0x0',
          rflags: IF_ON,
        },
      },
      code: { 0: [{ listing: 'faultKernel', marks: ['sleep', 'pte'] }] },
      stack: { 0: FAULT_STACK },
      ns: 2_000,
      lessons: single
        ? ['demand-paging', 'context-switch']
        : ['demand-paging', 'scheduling-basics'],
      message: {
        path: ['isr', 'cpu0', ...viaBus('cpu0', 'ram.pc').slice(1)],
        label: 'PTE: present, frame 0x3c1',
        kind: 'control',
      },
      cpus: { 0: { mode: 'kernel', running: 'run.fault' } },
      cells: { 'ram.pc': { text: 'cell.pte', params: { f: '0x3c1' }, tone: 'ok' } },
    });
    ev.push({
      narration: 'mem.retry',
      tlb: { 0: [TEXT_TLB, NEW_TLB] },
      cache: { 0: [PT_LINE_WRITTEN, { addr: '0x3c1000', state: 'E', what: 'counters line' }] },
      regs: { 0: { ...USER, ...LOADED, cr2: '0x7f3a1c2a1008' } },
      // the retry completes: RIP is at the next instruction, as at the end of the other variants
      code: {
        0: [
          { listing: 'loadAsm', marks: ['load', 'next'] },
          { listing: 'mmu', marks: ['walk', 'fill'] },
        ],
      },
      stack: { 0: ['read_counter', 'main'] },
      ns: 150,
      counts: { tlbMiss: 1, cacheMiss: 1 },
      lessons: ['paging-translation', 'demand-paging'],
      message: {
        path: ['cpu0', 'cpu0.tlb', 'cpu0.cache', 'bus', 'ram.buf'],
        label: 'retry: mov rax, [VA]',
        kind: 'control',
      },
      cpus: { 0: { mode: 'user', running: 'run.p1' } },
    });
    ev.push({
      narration: 'mem.done.fault',
      ns: 0,
      lessons: ['paging-performance'],
      active: ['cpu0'],
    });
    return ev;
  },
};
