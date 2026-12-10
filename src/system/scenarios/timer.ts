import { KERNEL_FRAMES, vm } from './memory';
import { EDITOR, NOBODY, fds } from './pcb';
import {
  EDITOR_CODE,
  EDITOR_REGS,
  EDITOR_STACK,
  IF_OFF,
  IF_ON,
  kstack,
  ksym,
  userSaved,
  usym,
  irqRsp,
} from './cpu';
import { viaBus, type ProcId } from '../components';
import type { Scenario, ScenarioEvent } from '../engine';

export type TimerVariant = 'switch' | 'continue';

const GCC = {
  pid: 5230,
  ppid: 5101,
  cr3: '0x14e22000',
  fds: ['0 → /dev/null', '1 → pipe:[90112]', '2 → pipe:[90112]', '3 → main.c (pos 8192)'],
  vm: [
    vm('0x55e7b1000000', '0x55e7b1400000', 'r-x', '/usr/bin/gcc'),
    vm('0x55e7b3800000', '0x55e7b4200000', 'rw-', '[heap]'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffd1a9a9000', '0x7ffd1a9ca000', 'rw-', '[stack]'),
  ],
};
const PLAYER = {
  pid: 3302,
  ppid: 1,
  cr3: '0x0f19d000',
  fds: [...fds('/dev/null'), '3 → /dev/snd/pcmC0D0p'],
  vruntimeMs: 814.5,
  vm: [
    vm('0x55f0a8e00000', '0x55f0a8e40000', 'r-x', '/usr/bin/player'),
    vm('0x55f0a9b00000', '0x55f0a9b80000', 'rw-', '[heap] (audio buffer)'),
    vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
    vm('0x7ffc55e62000', '0x7ffc55e83000', 'rw-', '[stack]'),
  ],
};
const GCC_BIN = 0x55e7b1000000n;
const GCC_USER = {
  rip: usym(GCC_BIN, 'optimize', 140),
  rsp: '0x7ffd1a9c8e40',
  rax: '0x55e7b3a1c8f0',
  rdi: '0x55e7b3a1c8f0 (insn)',
  rsi: '0x4',
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
};
const GCC_CODE = [{ listing: 'gccLoop' as const, marks: ['loop'] }];
const GCC_STACK = ['optimize', 'rest_of_compilation', 'main'];
/** The process that gets the CPU, as it was left when it was last preempted. */
const NEXT_USER = {
  rip: usym(0x55f0a8e00000n, 'mix_audio', 52),
  rsp: '0x7ffc55e81b30',
  rax: '0x200',
  rdi: '0x55f0a9b14000 (frames)',
  rsi: '0x200',
  rdx: '0x2',
  rflags: IF_ON,
  cr2: '0x0',
};
const TLB0 = [
  { vpn: '0x55e7b1013', pfn: '0x2c7a1', pcid: 1, what: 'gcc .text' },
  { vpn: '0x55e7b3a1c', pfn: '0x2d010', pcid: 1, what: 'gcc heap' },
  { vpn: '0x55f0a8e1b', pfn: '0x31e02', pcid: 2, what: 'player .text (from its last run)' },
];
const TICK_STACK = [
  'update_curr',
  'task_tick_fair',
  'sched_tick',
  'update_process_times',
  'tick_nohz_handler',
  'hrtimer_interrupt',
  'sysvec_apic_timer_interrupt',
];
const SCHED_STACK = [
  '__schedule',
  'schedule',
  'irqentry_exit_to_user_mode',
  'sysvec_apic_timer_interrupt',
];

/** CPU time charged to P1 by one tick (a 4 ms tick at 250 Hz). */
const TICK_MS = 4;

/**
 * The local APIC timer interrupts CPU 0 while P1 computes. Either P1 keeps the CPU, or the tick
 * finds that another process should run and the kernel switches context. Dual core: P2 runs on
 * CPU 1 with its own timer and run queue, and P3 waits in CPU 0's queue.
 */
export const timer: Scenario<TimerVariant> = {
  id: 'timer',
  title: 'scenario.timer',
  variants: ['switch', 'continue'],
  variantLabel: (v) => (v === 'switch' ? 'variant.switch' : 'variant.continue'),
  observe: [
    { cmd: 'grep -E "LOC|Local timer" /proc/interrupts', desc: 'obs.tm.0' },
    { cmd: 'grep ctxt_switches /proc/<pid>/status', desc: 'obs.tm.1' },
    { cmd: 'cat /proc/<pid>/sched', desc: 'obs.tm.2' },
    { cmd: 'vmstat 1', desc: 'obs.tm.3' },
  ],
  initial: ({ cores, variant }) => {
    const p1Start = variant === 'switch' ? 812 : 808;
    return {
      cores,
      cpus:
        cores === 1
          ? [{ mode: 'user', running: 'run.p1' }]
          : [
              { mode: 'user', running: 'run.p1' },
              { mode: 'user', running: 'run.p2' },
            ],
      procs:
        cores === 1
          ? {
              p1: { status: 'running', cpu: 0, label: 'prog.gcc', ...GCC, vruntimeMs: p1Start },
              p2: { status: 'ready', cpu: 0, label: 'prog.player', ...PLAYER },
              p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
            }
          : {
              p1: { status: 'running', cpu: 0, label: 'prog.gcc', ...GCC, vruntimeMs: p1Start },
              p2: {
                status: 'running',
                cpu: 1,
                label: 'prog.editor',
                ...EDITOR,
                vruntimeMs: 640.2,
              },
              p3: { status: 'ready', cpu: 0, label: 'prog.player', ...PLAYER },
            },
      // The player was preempted in user mode; its user state waits on its kernel stack.
      ptRegs: { [cores === 1 ? 'p2' : 'p3']: userSaved(NEXT_USER.rip, NEXT_USER.rsp) },
      regs: cores === 1 ? [GCC_USER] : [GCC_USER, EDITOR_REGS],
      code: cores === 1 ? [GCC_CODE] : [GCC_CODE, EDITOR_CODE],
      stack: cores === 1 ? [GCC_STACK] : [GCC_STACK, EDITOR_STACK],
      tlb: cores === 1 ? [TLB0] : [TLB0, []],
      frames: [
        KERNEL_FRAMES,
        {
          pfn: '0x05a1c',
          use: 'frame.slab',
          params: { what: 'task_struct (PCBs)' },
          tone: 'muted',
        },
        { pfn: '0x14e22', use: 'frame.pt', params: { p: 'P1 gcc' }, tone: 'muted' },
        { pfn: '0x0f19d', use: 'frame.pt', params: { p: 'player' }, tone: 'muted' },
      ],
      labels: {
        isr: 'lbl.timerIrq',
        'ram.kernel': 'lbl.ram.kernel',
        'ram.pc': 'tm.ram.p1',
        'ram.buf': cores === 1 ? 'tm.ram.p2' : 'tm.ram.p3',
      },
      cells: {
        'ram.pc': { text: 'tm.cell.onCpu', tone: 'muted' },
        'ram.buf': { text: 'tm.cell.saved', tone: 'muted' },
      },
    };
  },
  script: ({ cores, variant }) => {
    const p1Start = variant === 'switch' ? 812 : 808;
    const single = cores === 1;
    const next: ProcId = single ? 'p2' : 'p3';
    const params = { next: single ? 'P2' : 'P3' };
    const ev: ScenarioEvent[] = [];
    ev.push({
      narration: single ? 'tm.start.1' : 'tm.start.2',
      ns: 4_000_000,
      params,
      lessons: single
        ? ['timer-protection', 'scheduling-basics']
        : ['timer-protection', 'multiprocessor-scheduling'],
      active: ['p1', 'cpu0', 'cpu0.timer'],
    });
    ev.push({
      narration: 'tm.fire',
      ns: 100,
      counts: { interrupt: 1 },
      lessons: ['timer-protection', 'interrupts'],
      message: { path: ['cpu0.timer', 'cpu0'], label: 'local APIC timer', kind: 'interrupt' },
    });
    ev.push({
      narration: 'tm.enter',
      // gcc was interrupted in user mode, so the handler stays on gcc's kernel stack (Linux ≥ 5.12)
      regs: {
        0: { rip: ksym('sysvec_apic_timer_interrupt'), rsp: irqRsp(0, GCC.pid), rflags: IF_OFF },
      },
      code: {
        0: [
          { listing: 'irqEntry', marks: ['sysvec'] },
          { listing: 'timerKernel', marks: ['irq'] },
        ],
      },
      stack: { 0: ['sysvec_apic_timer_interrupt', 'asm_sysvec_apic_timer_interrupt'] },
      ns: 300,
      lessons: ['interrupts', 'dual-mode'],
      message: { path: ['cpu0', 'isr'], label: 'timer vector', kind: 'interrupt' },
      cpus: { 0: { mode: 'kernel', running: 'run.isr' } },
    });
    ev.push({
      narration: variant === 'switch' ? 'tm.tick.switch' : 'tm.tick.continue',
      // seven frames deep on gcc's kernel stack (TICK_STACK)
      regs: { 0: { rip: ksym('update_curr', 60), rsp: kstack(GCC.pid, 7) } },
      code: {
        // a 4 ms tick (250 Hz) always uses up the default EEVDF slice: 0.70 ms (0.75 ms in
        // 6.6–6.14) × (1 + log2 min(CPUs, 8)), at most about 3 ms (2.8 ms since 6.15; since 6.12 a
        // task may ask for a longer one with sched_setattr), so both variants set “need
        // reschedule” (Fix10 M-timer-01, Fix13 M-timer-01, Fix14 R1-system-timer-01). A 1 ms tick
        // at 1000 Hz can be shorter.
        0: [{ listing: 'timerKernel', marks: ['tick', 'flag'] }],
      },
      stack: { 0: TICK_STACK },
      ns: 1000,
      procs: { p1: { vruntimeMs: p1Start + TICK_MS } },
      params: variant === 'switch' ? params : undefined,
      lessons: ['linux-cfs', 'scheduling-basics'],
      message: { path: ['isr', 'sched'], label: 'sched_tick()', kind: 'control' },
    });
    if (variant === 'continue') {
      ev.push({
        narration: 'tm.repick',
        regs: { 0: { rip: ksym('__schedule', 300), rsp: kstack(5230, 3), rflags: IF_OFF } },
        code: { 0: [{ listing: 'timerKernel', marks: ['check', 'pick'] }] },
        stack: { 0: SCHED_STACK },
        ns: 400,
        params,
        lessons: ['linux-cfs', 'scheduling-queues'],
        message: { path: ['sched', 'cpu0'], label: 'schedule() → P1', kind: 'control' },
        cpus: { 0: { running: 'run.sched' } },
      });
      ev.push({
        narration: 'tm.return',
        regs: { 0: GCC_USER },
        code: { 0: [{ listing: 'irqEntry', marks: ['exit'] }, ...GCC_CODE] },
        stack: { 0: GCC_STACK },
        ns: 200,
        lessons: ['interrupts', 'dual-mode'],
        message: { path: ['isr', 'p1'], label: 'iret → P1', kind: 'control' },
        cpus: { 0: { mode: 'user', running: 'run.p1' } },
      });
      ev.push({
        narration: 'tm.done.continue',
        code: { 0: GCC_CODE },
        ns: 0,
        lessons: ['timer-protection'],
        active: ['p1'],
      });
      return ev;
    }
    ev.push({
      narration: 'tm.pick',
      regs: { 0: { rip: ksym('__schedule', 300), rsp: kstack(5230, 3), rflags: IF_OFF } },
      code: { 0: [{ listing: 'timerKernel', marks: ['check', 'pick'] }] },
      stack: { 0: SCHED_STACK },
      ns: 500,
      params,
      lessons: ['scheduling-queues', 'process-states'],
      message: { path: ['sched', 'cpu0'], label: `schedule() → ${params.next}`, kind: 'control' },
      procs: { p1: { status: 'ready' } },
      cpus: { 0: { running: 'run.sched' } },
    });
    ev.push({
      narration: 'tm.save',
      params,
      regs: {
        0: {
          rip: ksym('__switch_to_asm', 12),
          rsp: kstack(5230, 5),
          // __switch_to_asm(prev, next): RDI / RSI already hold the two task_structs here.
          rdi: '0xffff888005a1c000',
          rsi: '0xffff888005a1e000',
          cr3: `${PLAYER.cr3} (${params.next})`,
        },
      },
      code: {
        0: [
          { listing: 'timerKernel', marks: ['switch', 'mm', 'save'] },
          { listing: 'switchAsm', marks: ['save'] },
        ],
      },
      stack: { 0: ['__switch_to_asm', 'context_switch', ...SCHED_STACK] },
      ns: 300,
      // the address space (CR3, and with it the TLB's tagged entries) changes in this step
      lessons: ['context-switch', 'tlb'],
      active: ['cpu0.tlb'],
      message: {
        path: viaBus('cpu0', 'ram.pc'),
        label: `CR3 ← ${params.next}, save P1 regs`,
        kind: 'data',
      },
      cells: { 'ram.pc': { text: 'tm.cell.saved', tone: 'ok' } },
    });
    ev.push({
      narration: 'tm.load',
      procs: { [next]: { status: 'running' } },
      regs: {
        0: {
          rip: ksym('__switch_to_asm', 30),
          rsp: kstack(PLAYER.pid, 5),
          // direct map: 0xffff888000000000 + PFN × 4 KiB, so task_struct at frame 0x05a1c (Fix10 L-timer-04)
          rax: '0xffff888005a1c000 (prev: P1 task_struct)',
          rdi: '0xffff888005a1c000',
          rsi: '0xffff888005a1e000',
          rdx: '0x0',
          cr3: undefined,
        },
      },
      code: {
        0: [
          { listing: 'timerKernel', marks: ['switch', 'load'] },
          { listing: 'switchAsm', marks: ['load'] },
        ],
      },
      stack: { 0: ['__switch_to_asm', 'context_switch', ...SCHED_STACK] },
      ns: 500,
      params,
      lessons: ['context-switch'],
      message: {
        path: viaBus('ram.buf', 'cpu0'),
        label: `restore ${params.next} regs`,
        kind: 'data',
      },
      cells: { 'ram.buf': { text: 'tm.cell.onCpu', tone: 'ok' } },
    });
    ev.push({
      narration: 'tm.resume',
      tlb: {
        0: [
          ...TLB0,
          { vpn: '0x55f0a9b14', pfn: '0x31f44', pcid: 2, what: 'player audio-frame buffer' },
        ],
      },
      regs: { 0: NEXT_USER },
      code: {
        0: [
          { listing: 'irqEntry', marks: ['exit'] },
          { listing: 'playerLoop', marks: ['mix'] },
        ],
      },
      stack: { 0: ['mix_audio', 'audio_thread', 'start_thread'] },
      ns: 200,
      // the player's first touch of its audio-frame buffer misses the TLB and fills the entry above
      counts: { tlbMiss: 1 },
      params,
      lessons: ['context-switch', 'dual-mode'],
      message: { path: ['sched', next], label: `iret → ${params.next}`, kind: 'control' },
      cpus: { 0: { mode: 'user', running: single ? 'run.p2' : 'run.p3' } },
    });
    ev.push({
      narration: single ? 'tm.done.switch.1' : 'tm.done.switch.2',
      code: { 0: [{ listing: 'playerLoop', marks: ['mix'] }] },
      ns: 0,
      lessons: single ? ['context-switch'] : ['context-switch', 'multiprocessor-scheduling'],
      active: [next, 'cpu0'],
    });
    return ev;
  },
};
