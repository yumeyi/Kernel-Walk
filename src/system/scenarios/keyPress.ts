import { KERNEL_FRAMES, vm } from './memory';
import { EDITOR, NOBODY, fds } from './pcb';
import { viaBus } from '../components';
import {
  EDITOR_CODE,
  EDITOR_REGS,
  EDITOR_STACK,
  IDLE_CODE,
  IDLE_REGS,
  IDLE_STACK,
  IF_ON,
  LIBC,
  inIrq,
  kstack,
  ksym,
  userSaved,
  usym,
} from './cpu';
import type { Cell, Scenario, ScenarioEvent } from '../engine';

export type KeyPressVariant = 'key' | 'enter';

const CAT_PID = 3011;
/** A kworker thread runs the deferred TTY work (flush_to_ldisc). */
const KWORKER_PID = 87;
const IRQ_STACK = [
  'i8042_interrupt',
  '__handle_irq_event_percpu',
  'common_interrupt',
  'asm_common_interrupt',
];
const WORK_STACK = [
  'n_tty_receive_buf_common',
  'tty_ldisc_receive_buf',
  'flush_to_ldisc',
  'process_one_work',
  'worker_thread',
];
const READ_STACK = [
  'n_tty_read',
  'tty_read',
  'vfs_read',
  'ksys_read',
  'do_syscall_64',
  'entry_SYSCALL_64',
];
const TTY = '0xffff888104a10000 (tty)';
/**
 * The TTY worker inside `fn`. `args` are RDI and RSI in the order of `fn`'s own signature:
 * `n_tty_receive_char(tty, c)` but `echo_char(c, tty)`. `depth`: frames below the top of the
 * worker's kernel stack (the call stack shown, less one).
 */
const worker = (
  fn: string,
  off: number,
  depth: number,
  args: readonly [string, string] = [TTY, '0x0'],
) => ({
  rip: ksym(fn, off),
  rsp: kstack(KWORKER_PID, depth),
  rax: '0x0',
  rdi: args[0],
  rsi: args[1],
  rdx: '0x0',
  rflags: IF_ON,
  cr2: '0x0',
});
/** cat's 4 KB buffer lives in its caller's stack frame, above the RSP it has inside read(). */
const CAT_BUF = '0x7ffe0d4a8f30 (buf)';

/** cat sleeps inside read(); SYSCALL saved the address after itself in glibc's read(). */
const CAT_SAVED = userSaved(usym(LIBC, 'read', 7), '0x7ffe0d4a8f18');

const text = (s: string, tone: Cell['tone'] = 'ok'): Cell => ({
  text: 'cell.text',
  params: { s },
  tone,
});

/**
 * A key press on a PS/2 keyboard while `cat` waits in `read()` on a text console in canonical
 * mode. A letter is buffered and echoed; Enter completes the line, wakes cat and makes it print it.
 * Single core: P2 runs on CPU 0 meanwhile. Dual core: P2 on CPU 1, CPU 0 idle.
 */
export const keyPress: Scenario<KeyPressVariant> = {
  id: 'key-press',
  title: 'scenario.key-press',
  variants: ['key', 'enter'],
  variantLabel: (v) => (v === 'key' ? 'variant.key' : 'variant.enter'),
  observe: [
    { cmd: 'stty -a', desc: 'obs.key.0' },
    // no `; stty sane` after cat: Ctrl-C makes the shell drop the rest of the list
    { cmd: 'stty -icanon; cat', desc: 'obs.key.1' },
    { cmd: 'grep -i -E "i8042|keyboard" /proc/interrupts', desc: 'obs.key.2' },
    { cmd: 'sudo evtest', desc: 'obs.key.3' },
  ],
  initial: ({ cores, variant }) => ({
    cores,
    cpus:
      cores === 1
        ? [{ mode: 'user', running: 'run.p2' }]
        : [
            { mode: 'idle', running: 'run.idle' },
            { mode: 'user', running: 'run.p2' },
          ],
    procs: {
      p1: {
        status: 'waiting',
        cpu: 0,
        label: 'prog.cat',
        pid: 3011,
        ppid: 2790,
        cr3: '0x12a0c000',
        fds: fds('/dev/tty1'),
        waitOn: 'wait.tty',
        vm: [
          vm('0x55d0c3a40000', '0x55d0c3a60000', 'r-x', '/usr/bin/cat'),
          vm('0x7f1c2a800000', '0x7f1c2a9b5000', 'r-x', 'libc.so.6'),
          vm('0x7ffe0d489000', '0x7ffe0d4aa000', 'rw-', '[stack] (buf is here)'),
        ],
      },
      p2: { status: 'running', cpu: cores - 1, label: 'prog.editor', ...EDITOR },
      p3: { status: 'absent', cpu: 0, label: 'prog.app', ...NOBODY },
    },
    ptRegs: { p1: CAT_SAVED },
    regs: cores === 1 ? [EDITOR_REGS] : [IDLE_REGS, EDITOR_REGS],
    code: cores === 1 ? [EDITOR_CODE] : [IDLE_CODE, EDITOR_CODE],
    stack: cores === 1 ? [EDITOR_STACK] : [IDLE_STACK, EDITOR_STACK],
    frames: [
      KERNEL_FRAMES,
      { pfn: '0x0b3c2', use: 'frame.slab', params: { what: 'tty read buffer' }, tone: 'muted' },
      {
        pfn: '0x12f30',
        use: 'frame.anon',
        params: { p: 'P1', what: '[stack] buf' },
        tone: 'muted',
      },
    ],
    labels: {
      pcache: 'lbl.tty',
      blk: 'lbl.console',
      driver: 'lbl.kbd',
      'ram.kernel': 'lbl.ram.kernel',
      'ram.pc': 'lbl.ram.ttybuf',
      'ram.buf': 'lbl.ram.p1buf',
    },
    cells: {
      'ram.pc': text(variant === 'key' ? 'h' : 'hi', 'muted'),
      'ram.buf': { text: 'cell.bytes', params: { n: 0 }, tone: 'muted' },
      keyboard: { text: 'cell.idle', tone: 'muted' },
      display: text(variant === 'key' ? 'h' : 'hi', 'muted'),
    },
  }),
  script: ({ cores, variant }) => {
    const single = cores === 1;
    const enter = variant === 'enter';
    const ev: ScenarioEvent[] = [];
    ev.push({
      narration: single ? 'key.start.1' : 'key.start.2',
      ns: 0,
      lessons: ['io-interface', 'process-states'],
      active: ['p1', 'ram.pc'],
    });
    ev.push({
      narration: enter ? 'key.press.enter' : 'key.press.key',
      ns: 1_000,
      lessons: ['io-hardware', 'interrupts'],
      message: { path: viaBus('keyboard', 'intc'), label: 'IRQ 1', kind: 'interrupt' },
      cells: {
        keyboard: {
          text: 'cell.scancode',
          params: { code: enter ? '0x1C' : '0x17' },
          tone: 'warn',
        },
      },
    });
    ev.push({
      narration: single ? 'key.irq.1' : 'key.irq.2',
      regs: { 0: inIrq(0, 'i8042_interrupt', 0, single ? EDITOR.pid : undefined) },
      code: { 0: [{ listing: 'irqEntry', marks: ['entry', 'call'] }] },
      stack: { 0: IRQ_STACK },
      ns: 500,
      counts: { interrupt: 1 },
      lessons: ['interrupts', 'dual-mode'],
      message: {
        path: [...viaBus('intc', 'cpu0'), 'driver'],
        label: 'IRQ 1 → vector',
        kind: 'interrupt',
      },
      cpus: { 0: { mode: 'kernel', running: 'run.isr' } },
    });
    ev.push({
      narration: enter ? 'key.read.enter' : 'key.read.key',
      regs: {
        0: {
          ...inIrq(0, 'i8042_interrupt', 40, single ? EDITOR.pid : undefined),
          rax: enter ? '0x1c (scan code)' : '0x17 (scan code)',
        },
      },
      code: { 0: [{ listing: 'ttyKernel', marks: ['inb'] }] },
      ns: 1_000,
      lessons: ['io-hardware', 'io-methods'],
      message: {
        path: ['driver', 'cpu0', ...viaBus('cpu0', 'keyboard').slice(1)],
        label: 'inb(0x60)',
        kind: 'control',
      },
      cells: { keyboard: { text: 'cell.idle', tone: 'muted' } },
    });
    ev.push({
      narration: 'key.ack',
      ns: 500,
      lessons: ['interrupts', 'kernel-io-subsystem'],
      message: {
        // The EOI is a write to the core's own local APIC: it never leaves the CPU.
        path: ['driver', 'cpu0'],
        label: 'EOI → local APIC',
        kind: 'control',
      },
      regs: { 0: inIrq(0, 'i8042_interrupt', 120, single ? EDITOR.pid : undefined) },
      // The interrupt exit does not iretq back to the interrupted task: the woken worker is
      // pending (need_resched), so irqentry_exit() calls schedule() first, on one core or two.
      code: { 0: [{ listing: 'ttyKernel', marks: ['irq-serio'] }] },
    });
    ev.push({
      narration: enter
        ? single
          ? 'key.tty.enter.1'
          : 'key.tty.enter.2'
        : single
          ? 'key.tty.key.1'
          : 'key.tty.key.2',
      procs: single ? { p2: { status: 'ready' } } : undefined,
      cpus: { 0: { mode: 'kernel', running: 'run.kworker' } },
      // n_tty echoes first, then queues (n_tty_receive_char; for '\n' the special path echoes,
      // then n_tty_receive_handle_newline() queues, moves canon_head and wakes the readers).
      regs: { 0: worker('echo_char', 18, 6, [enter ? "0x0a ('\\n')" : "0x69 ('i')", TTY]) },
      code: { 0: [{ listing: 'ttyKernel', marks: enter ? ['icrnl', 'echo'] : ['echo'] }] },
      stack: { 0: ['echo_char', 'n_tty_receive_char', ...WORK_STACK] },
      ns: 5_000,
      lessons: ['kernel-io-subsystem', 'io-interface'],
      message: {
        path: ['pcache', 'blk', 'cpu0', ...viaBus('cpu0', 'display').slice(1)],
        label: enter ? 'echo "\\n"' : 'echo "i"',
        kind: 'data',
      },
      cells: { display: text(enter ? 'hi⏎' : 'hi') },
    });
    ev.push({
      narration: enter ? 'key.queue.enter' : 'key.queue.key',
      regs: {
        0: worker('n_tty_receive_char', 30, 5, [TTY, enter ? "0x0a ('\\n')" : "0x69 ('i')"]),
      },
      code: { 0: [{ listing: 'ttyKernel', marks: ['tty'] }] },
      stack: { 0: ['n_tty_receive_char', ...WORK_STACK] },
      ns: 1_000,
      lessons: ['io-interface', 'kernel-io-subsystem'],
      message: {
        path: ['pcache', 'cpu0', ...viaBus('cpu0', 'ram.pc').slice(1)],
        label: enter ? 'put_tty_queue("\\n")' : 'put_tty_queue("i")',
        kind: 'data',
      },
      cells: { 'ram.pc': text(enter ? 'hi⏎' : 'hi', 'accent') },
      active: ['ram.pc'],
    });
    const back = single
      ? { 0: { mode: 'user' as const, running: 'run.p2' as const } }
      : { 0: { mode: 'idle' as const, running: 'run.idle' as const } };
    if (!enter) {
      ev.push({
        narration: single ? 'key.eoi.1' : 'key.eoi.2',
        ns: 300,
        lessons: ['io-interface', 'scheduling-basics'],
        procs: single ? { p2: { status: 'running' } } : undefined,
        cpus: back,
        regs: { 0: single ? EDITOR_REGS : IDLE_REGS },
        code: { 0: single ? EDITOR_CODE : IDLE_CODE },
        stack: { 0: single ? EDITOR_STACK : IDLE_STACK },
        active: ['p1'],
      });
      ev.push({
        narration: 'key.done.key',
        ns: 0,
        lessons: ['io-methods'],
        active: ['p1', 'ram.pc'],
      });
      return ev;
    }
    ev.push({
      narration: 'key.wake',
      regs: { 0: worker('__wake_up', 24, 6) },
      code: { 0: [{ listing: 'ttyKernel', marks: ['line', 'wake'] }] },
      stack: { 0: ['__wake_up', 'n_tty_receive_char', ...WORK_STACK] },
      ns: 1_000,
      lessons: ['process-states', 'scheduling-queues'],
      message: { path: ['pcache', 'sched'], label: 'wake_up(cat)', kind: 'control' },
      procs: { p1: { status: 'ready', waitOn: undefined } },
      active: ['p1'],
    });
    ev.push({
      narration: single ? 'key.switch.1' : 'key.switch.2',
      regs: {
        0: {
          rip: ksym('wait_woken', 70),
          rsp: kstack(CAT_PID, 6),
          rax: '0x0',
          rdi: TTY,
          rsi: CAT_BUF,
          rdx: '0x1000',
          rflags: IF_ON,
          cr2: '0x0',
        },
      },
      code: { 0: [{ listing: 'ttyKernel', marks: ['sleep'] }] },
      stack: { 0: ['wait_woken', ...READ_STACK] },
      ns: 1_500,
      lessons: single
        ? ['context-switch', 'scheduling-basics']
        : ['multiprocessor-scheduling', 'scheduling-basics'],
      message: { path: ['sched', 'cpu0'], label: 'switch_to(cat)', kind: 'control' },
      procs: single
        ? { p1: { status: 'running' }, p2: { status: 'ready' } }
        : { p1: { status: 'running' } },
      cpus: { 0: { mode: 'kernel', running: 'run.p1k' } },
      active: ['p1'],
    });
    ev.push({
      narration: 'key.copy',
      regs: {
        0: {
          rip: usym(LIBC, 'read', 7),
          rsp: '0x7ffe0d4a8f18',
          rax: '0x3 (returns 3)',
          rdi: '0x0 (stdin)',
          rsi: CAT_BUF,
          rdx: '0x1000',
          rflags: IF_ON,
        },
      },
      code: {
        0: [
          { listing: 'ttyKernel', marks: ['copy'] },
          { listing: 'catStdin', marks: ['read'] },
        ],
      },
      stack: { 0: ['read', 'main'] },
      ns: 200,
      counts: { copyBytes: 3 },
      lessons: ['system-call-path', 'io-interface'],
      message: {
        path: ['ram.pc', 'bus', 'cpu0', 'bus', 'ram.buf'],
        label: 'copy_to_user() 3 B',
        kind: 'data',
      },
      cells: {
        'ram.pc': { text: 'cell.empty', tone: 'muted' },
        'ram.buf': { text: 'cell.bytes', params: { n: 3 }, tone: 'ok' },
      },
      cpus: { 0: { mode: 'user', running: 'run.p1' } },
    });
    ev.push({
      // write() copies the bytes from the user buffer (copy_from_user)
      counts: { copyBytes: 3 },
      narration: 'key.write',
      regs: {
        0: {
          rip: usym(LIBC, 'write', 20),
          rax: '0x3 (wrote 3 bytes)',
          rdi: '0x1 (stdout)',
          rdx: '0x3',
        },
      },
      code: { 0: [{ listing: 'catStdin', marks: ['write'] }] },
      stack: { 0: ['write', 'main'] },
      ns: 5_000,
      lessons: ['system-call-path', 'io-interface'],
      message: {
        path: ['p1', 'syscall', 'blk', 'cpu0', ...viaBus('cpu0', 'display').slice(1)],
        label: 'write(1, "hi\\n", 3)',
        kind: 'data',
      },
      cells: { display: text('hi⏎hi⏎') },
    });
    ev.push({
      narration: single ? 'key.done.enter.1' : 'key.done.enter.2',
      regs: { 0: single ? EDITOR_REGS : IDLE_REGS },
      code: { 0: single ? EDITOR_CODE : IDLE_CODE },
      stack: { 0: single ? EDITOR_STACK : IDLE_STACK },
      ns: single ? 1_800 : 800,
      // cat's next read() enters the kernel and sleeps there again.
      counts: { syscall: 1 },
      ptRegs: { p1: CAT_SAVED },
      lessons: ['process-states'],
      procs: single
        ? { p1: { status: 'waiting', waitOn: 'wait.tty' }, p2: { status: 'running' } }
        : { p1: { status: 'waiting', waitOn: 'wait.tty' } },
      cpus: back,
      active: ['p1'],
    });
    return ev;
  },
};
