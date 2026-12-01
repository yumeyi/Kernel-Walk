import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['syscall', 'interrupt', 'privileged'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'user' | 'enter' | 'kernel' | 'leave';
export const PHASES: Phase[] = ['user', 'enter', 'kernel', 'leave'];

export interface State {
  phase: Phase;
  /** Hardware mode bit: true while privileged instructions are allowed. */
  kernel: boolean;
  /** x86 privilege ring in use (0 = kernel, 3 = user). */
  ring: 0 | 3;
  /** The code that is running. */
  running: 'app' | 'other' | 'syscall' | 'timer' | 'fault' | 'scheduler';
  /** Most recent instruction attempted, with its outcome. */
  instr: { name: string; outcome: 'ok' | 'trying' | 'fault' } | null;
  /** The process was killed by the kernel. */
  killed: boolean;
}

interface Scripted {
  key: StringKey;
  mark: string | string[];
  phase: Phase;
  kernel: boolean;
  running: State['running'];
  instr?: State['instr'];
  killed?: boolean;
}

const SCRIPTS: Record<ScenarioId, Scripted[]> = {
  syscall: [
    {
      key: 'sys.compute',
      mark: 'user',
      phase: 'user',
      kernel: false,
      running: 'app',
      instr: { name: 'add eax, ebx', outcome: 'ok' },
    },
    {
      key: 'sys.call',
      mark: 'trap',
      phase: 'enter',
      kernel: false,
      running: 'app',
      instr: { name: 'syscall', outcome: 'ok' },
    },
    {
      key: 'sys.enter',
      mark: ['enter', 'enter-lstar'],
      phase: 'enter',
      kernel: true,
      running: 'syscall',
    },
    {
      key: 'sys.work',
      mark: 'handler',
      phase: 'kernel',
      kernel: true,
      running: 'syscall',
      instr: { name: 'out dx, al', outcome: 'ok' },
    },
    {
      key: 'sys.ret',
      mark: 'leave',
      phase: 'leave',
      kernel: true,
      running: 'syscall',
      instr: { name: 'sysret', outcome: 'ok' },
    },
    { key: 'sys.back', mark: 'user', phase: 'user', kernel: false, running: 'app' },
  ],
  interrupt: [
    {
      key: 'int.compute',
      mark: 'user',
      phase: 'user',
      kernel: false,
      running: 'app',
      instr: { name: 'add eax, ebx', outcome: 'ok' },
    },
    {
      key: 'int.irq',
      mark: ['enter', 'enter-idt'],
      phase: 'enter',
      kernel: true,
      running: 'timer',
    },
    { key: 'int.handler', mark: 'timer-handler', phase: 'kernel', kernel: true, running: 'timer' },
    { key: 'int.sched', mark: 'timer-sched', phase: 'kernel', kernel: true, running: 'scheduler' },
    {
      key: 'int.iret',
      mark: 'leave',
      phase: 'leave',
      kernel: true,
      running: 'scheduler',
      instr: { name: 'iret', outcome: 'ok' },
    },
    { key: 'int.back', mark: 'user', phase: 'user', kernel: false, running: 'app' },
  ],
  privileged: [
    {
      key: 'priv.compute',
      mark: 'user',
      phase: 'user',
      kernel: false,
      running: 'app',
      instr: { name: 'add eax, ebx', outcome: 'ok' },
    },
    {
      key: 'priv.try',
      mark: 'hlt',
      phase: 'user',
      kernel: false,
      running: 'app',
      // the refusal is the next step: the CPU raises the fault instead of executing it
      instr: { name: 'hlt', outcome: 'trying' },
    },
    {
      key: 'priv.fault',
      mark: ['enter', 'enter-idt'],
      phase: 'enter',
      kernel: true,
      running: 'fault',
      instr: { name: 'hlt', outcome: 'fault' },
    },
    {
      key: 'priv.kill',
      mark: 'gp-kill',
      phase: 'kernel',
      kernel: true,
      running: 'fault',
      killed: true,
    },
    {
      key: 'priv.sched',
      mark: 'gp-sched',
      // still choosing in the kernel; the return is the iret step
      phase: 'kernel',
      kernel: true,
      running: 'scheduler',
      killed: true,
    },
    {
      key: 'priv.iret',
      mark: 'leave',
      phase: 'leave',
      kernel: true,
      running: 'scheduler',
      instr: { name: 'iret', outcome: 'ok' },
      killed: true,
    },
    {
      key: 'priv.back',
      mark: 'user',
      phase: 'user',
      kernel: false,
      running: 'other',
      killed: true,
    },
  ],
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const first: State = {
    phase: 'user',
    kernel: false,
    ring: 3,
    running: 'app',
    instr: null,
    killed: false,
  };
  const steps: Step<State, StringKey>[] = [
    { state: first, narration: { key: `init.${scenario}` as StringKey }, marks: ['user'] },
  ];
  let prev = first;
  for (const sc of SCRIPTS[scenario]) {
    const state: State = {
      phase: sc.phase,
      kernel: sc.kernel,
      ring: sc.kernel ? 0 : 3,
      running: sc.running,
      // entering the kernel does not erase the instruction that caused it, but another process
      // running now has not executed it
      instr: sc.instr ?? (sc.running === 'other' ? null : prev.instr),
      killed: sc.killed ?? prev.killed,
    };
    steps.push({ state, narration: { key: sc.key }, marks: [sc.mark].flat() });
    prev = state;
  }
  return steps;
}

/** Instruction classes for the reference table. */
export const INSTRUCTIONS: { name: string; privileged: boolean; id: string }[] = [
  { name: 'add, mov reg, jmp', privileged: false, id: 'arith' },
  { name: 'mov reg, [mem]', privileged: false, id: 'memory' },
  { name: 'syscall / int 0x80', privileged: false, id: 'trap' },
  { name: 'hlt', privileged: true, id: 'hlt' },
  { name: 'in / out', privileged: true, id: 'io' },
  { name: 'cli / sti', privileged: true, id: 'cli' },
  { name: 'mov cr3, rax', privileged: true, id: 'cr3' },
  { name: 'lidt / lgdt', privileged: true, id: 'lidt' },
  { name: 'wrmsr', privileged: true, id: 'timer' },
];
