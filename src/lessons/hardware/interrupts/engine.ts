import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Interrupt handling walkthrough on a simplified x86-like CPU.
 *
 * Model (simplifications stated in the lesson text):
 *  - One interrupt-priority level (IPL). An IRQ is taken only if its priority > current IPL;
 *    otherwise it stays pending until the IPL drops. Exceptions and traps are synchronous and
 *    never masked.
 *  - The hardware pushes the interrupted PC/mode onto the kernel stack and jumps through the
 *    vector table; software saves the rest, runs the handler, restores, and executes `iret`.
 *  - System calls use the legacy `int 0x80` gate (vector 128) so that traps visibly go through
 *    the same table; x86-64 Linux uses the faster `syscall` instruction instead.
 */

export const SCENARIOS = ['device', 'syscall', 'exception', 'nested'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export type Phase = 'run' | 'signal' | 'save' | 'lookup' | 'handle' | 'restore' | 'resume';
export const PHASES: Phase[] = ['run', 'signal', 'save', 'lookup', 'handle', 'restore', 'resume'];

export type DeviceId = 'timer' | 'disk' | 'keyboard';
export type IrqState = 'idle' | 'asserted' | 'pending' | 'in-service';

export const DEVICES: { id: DeviceId; irq: number; vector: number; priority: number }[] = [
  { id: 'timer', irq: 0, vector: 32, priority: 3 },
  { id: 'disk', irq: 14, vector: 46, priority: 2 },
  { id: 'keyboard', irq: 1, vector: 33, priority: 1 },
];

export const VECTORS: { vector: number; kind: 'exception' | 'irq' | 'trap'; handler: string }[] = [
  { vector: 0, kind: 'exception', handler: 'divide_error' },
  { vector: 14, kind: 'exception', handler: 'page_fault' },
  { vector: 32, kind: 'irq', handler: 'timer_interrupt' },
  { vector: 33, kind: 'irq', handler: 'keyboard_interrupt' },
  { vector: 46, kind: 'irq', handler: 'disk_interrupt' },
  { vector: 128, kind: 'trap', handler: 'system_call' },
];

/** What the CPU is executing. */
export type Context =
  'user' | 'other-process' | 'keyboard' | 'disk' | 'timer' | 'syscall' | 'fault' | 'hw';

export interface Frame {
  /** The context that was interrupted. */
  context: Context;
  pc: string;
  mode: 'user' | 'kernel';
  ipl: number;
  /** Vector being served when this context was interrupted (restored by `iret`). */
  vector: number | null;
}

export interface IntState {
  phase: Phase;
  mode: 'user' | 'kernel';
  ipl: number;
  context: Context;
  pc: string;
  /** Kernel stack of saved contexts, oldest first. */
  stack: Frame[];
  /** Highlighted vector-table row. */
  vector: number | null;
  irq: Record<DeviceId, IrqState>;
  /** Value of the accumulator register as the program sees it (syscall number / return value). */
  eax: string;
  /** The interrupted process was terminated (exception scenario). */
  terminated: boolean;
}

const idleIrqs = (): Record<DeviceId, IrqState> => ({
  timer: 'idle',
  disk: 'idle',
  keyboard: 'idle',
});

export function deviceOf(id: DeviceId) {
  return DEVICES.find((d) => d.id === id)!;
}

/** Builds a trace by mutating a working state and snapshotting it at each step. */
class Builder {
  steps: Step<IntState, StringKey>[] = [];
  s: IntState = {
    phase: 'run',
    mode: 'user',
    ipl: 0,
    context: 'user',
    pc: 'main+0x24',
    stack: [],
    vector: null,
    irq: idleIrqs(),
    eax: '—',
    terminated: false,
  };

  step(phase: Phase, key: StringKey, marks: string[], params?: Record<string, string | number>) {
    this.s.phase = phase;
    this.steps.push({
      state: { ...this.s, stack: this.s.stack.map((f) => ({ ...f })), irq: { ...this.s.irq } },
      narration: { key, params },
      marks,
    });
  }

  /** Hardware part of taking an interrupt/trap: push context, enter kernel mode. The PC is not
   *  loaded yet: that happens at the vector lookup (`lookup`). */
  push() {
    this.s.stack.push({
      context: this.s.context,
      pc: this.s.pc,
      mode: this.s.mode,
      ipl: this.s.ipl,
      vector: this.s.vector,
    });
    this.s.mode = 'kernel';
    this.s.context = 'hw';
  }

  /** Gate lookup: highlight the vector row and jump to the shared entry code. */
  lookup(vector: number, context: Context) {
    this.s.vector = vector;
    this.s.context = context;
    this.s.pc = 'common_entry';
  }

  /** Hardware entry and `common_entry` up to the handler, as one step (nested scenario). */
  enter(vector: number, context: Context, ipl: number) {
    this.push();
    this.lookup(vector, context);
    this.s.ipl = ipl;
    this.s.pc = VECTORS.find((v) => v.vector === vector)!.handler;
  }

  /** `iret`: pop the saved context. */
  leave() {
    const f = this.s.stack.pop()!;
    this.s.mode = f.mode;
    this.s.context = f.context;
    this.s.pc = f.pc;
    this.s.ipl = f.ipl;
    this.s.vector = f.vector;
  }
}

function deviceScenario(b: Builder) {
  b.step('run', 'device.run', ['user']);
  b.s.irq.keyboard = 'asserted';
  b.step('signal', 'device.signal', ['check']);
  // The CPU finishes the current instruction first, so the saved PC is the next one.
  b.s.pc = 'main+0x26';
  b.push();
  b.step('save', 'device.save', ['hw-save']);
  b.lookup(33, 'keyboard');
  b.step('lookup', 'device.lookup', ['lookup', 'vec-33']);
  b.s.ipl = deviceOf('keyboard').priority;
  b.s.irq.keyboard = 'in-service';
  b.s.pc = 'keyboard_interrupt';
  b.step('handle', 'device.handle', ['save-regs', 'mask', 'dispatch', 'kbd']);
  b.s.irq.keyboard = 'idle';
  b.step('handle', 'device.eoi', ['eoi-kbd']);
  b.s.pc = 'common_entry';
  b.s.ipl = 0;
  b.step('restore', 'device.restore', ['unmask', 'restore']);
  b.leave();
  b.step('resume', 'device.resume', ['iret']);
  b.step('run', 'device.continue', ['user']);
}

function syscallScenario(b: Builder) {
  b.s.pc = 'read+0x10';
  b.step('run', 'syscall.run', ['user']);
  b.s.eax = '3';
  b.step('signal', 'syscall.trap', ['trap']);
  // A trap saves the address after the trapping instruction.
  b.s.pc = 'read+0x12';
  b.push();
  b.step('save', 'syscall.save', ['hw-save']);
  b.lookup(128, 'syscall');
  b.step('lookup', 'syscall.lookup', ['lookup', 'vec-128']);
  // A trap does not change the IPL, but common_entry still runs raise_ipl()/set_ipl(old).
  b.s.pc = 'sys_read';
  b.step('handle', 'syscall.dispatch', [
    'save-regs',
    'mask',
    'dispatch',
    'syscall-nr',
    'syscall-call',
  ]);
  b.s.eax = '4';
  b.step('handle', 'syscall.return', ['syscall-ret']);
  b.s.pc = 'common_entry';
  b.step('restore', 'syscall.restore', ['unmask', 'restore']);
  b.leave();
  b.step('resume', 'syscall.resume', ['iret']);
  b.s.pc = 'main+0x40';
  b.step('run', 'syscall.continue', ['user']);
}

function exceptionScenario(b: Builder) {
  b.s.pc = 'main+0x31';
  b.step('run', 'exception.run', ['user']);
  b.step('signal', 'exception.detect', ['trap']);
  b.push();
  b.step('save', 'exception.save', ['hw-save']);
  b.lookup(0, 'fault');
  b.step('lookup', 'exception.lookup', ['lookup', 'vec-0']);
  b.s.pc = 'divide_error';
  b.step('handle', 'exception.handle', ['save-regs', 'mask', 'dispatch', 'fault']);
  b.s.terminated = true;
  b.s.stack = [];
  b.s.vector = null;
  // still in common_entry: schedule() is only reached through do_exit() in the next step
  b.s.pc = 'common_entry';
  b.s.context = 'fault';
  // nothing is restored: back in common_entry the pending fatal signal ends the process, its saved
  // state is discarded, and do_exit() calls the scheduler
  b.step('handle', 'exception.kill', ['exit']);
  b.s.mode = 'user';
  b.s.context = 'other-process';
  b.s.pc = 'other+0x10';
  // the other process returns through its own kernel stack, saved when it was switched out
  b.step('resume', 'exception.next', ['iret']);
}

function nestedScenario(b: Builder) {
  b.step('run', 'nested.run', ['user']);
  b.s.irq.disk = 'asserted';
  b.step('signal', 'nested.disk', ['check']);
  b.s.pc = 'main+0x26';
  b.enter(46, 'disk', b.s.ipl);
  b.s.ipl = deviceOf('disk').priority;
  b.s.irq.disk = 'in-service';
  b.s.pc = 'disk_interrupt';
  b.s.vector = 46;
  b.step('lookup', 'nested.diskEnter', [
    'hw-save',
    'lookup',
    'vec-46',
    'save-regs',
    'mask',
    'dispatch',
  ]);
  b.step('handle', 'nested.diskRun', ['disk']);
  b.s.irq.keyboard = 'pending';
  b.step('signal', 'nested.kbdMasked', ['check'], {
    ipl: b.s.ipl,
    prio: deviceOf('keyboard').priority,
  });
  b.s.irq.timer = 'asserted';
  b.step('signal', 'nested.timer', ['check'], { ipl: b.s.ipl, prio: deviceOf('timer').priority });
  b.s.pc = 'disk_interrupt+0x1c';
  b.enter(32, 'timer', b.s.ipl);
  b.s.ipl = deviceOf('timer').priority;
  b.s.irq.timer = 'in-service';
  b.s.pc = 'timer_interrupt';
  b.s.vector = 32;
  // Combined save + vector lookup: labelled like the disk and keyboard entries.
  b.step('lookup', 'nested.timerEnter', [
    'hw-save',
    'lookup',
    'vec-32',
    'save-regs',
    'mask',
    'dispatch',
  ]);
  // like the disk and keyboard handlers, the timer handler acknowledges its own interrupt
  b.s.irq.timer = 'idle';
  b.step('handle', 'nested.timerRun', ['timer', 'eoi-timer']);
  b.leave();
  b.step('resume', 'nested.backToDisk', ['unmask', 'restore', 'iret']);
  b.s.irq.disk = 'idle';
  b.step('handle', 'nested.diskDone', ['disk', 'eoi-disk']);
  // set_ipl(old): IPL is back to 0, so the IPL no longer masks the keyboard. No interrupt is
  // taken before `iret` restores FLAGS (the model's IF = 0), so the registers are restored first.
  b.s.pc = 'common_entry';
  b.s.ipl = b.s.stack.at(-1)!.ipl;
  b.s.irq.keyboard = 'asserted';
  b.step('restore', 'nested.unmask', ['unmask', 'restore']);
  b.leave();
  b.step('resume', 'nested.diskIret', ['iret']);
  b.enter(33, 'keyboard', b.s.ipl);
  b.s.ipl = deviceOf('keyboard').priority;
  b.s.irq.keyboard = 'in-service';
  b.s.pc = 'keyboard_interrupt';
  b.s.vector = 33;
  b.step('lookup', 'nested.kbdNow', [
    'check',
    'hw-save',
    'lookup',
    'vec-33',
    'save-regs',
    'mask',
    'dispatch',
  ]);
  b.s.irq.keyboard = 'idle';
  b.step('handle', 'nested.kbdRun', ['kbd', 'eoi-kbd']);
  b.leave();
  b.step('resume', 'nested.resume', ['unmask', 'restore', 'iret']);
}

export function simulate(scenario: ScenarioId): Trace<IntState, StringKey> {
  const b = new Builder();
  ({
    device: deviceScenario,
    syscall: syscallScenario,
    exception: exceptionScenario,
    nested: nestedScenario,
  })[scenario](b);
  return b.steps;
}
