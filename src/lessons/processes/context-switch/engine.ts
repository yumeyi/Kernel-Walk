import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['timer', 'io', 'thread'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Phase = 'trap' | 'save' | 'choose' | 'load' | 'resume';
export const PHASES: Phase[] = ['trap', 'save', 'choose', 'load', 'resume'];
export type PState = 'running' | 'ready' | 'waiting';

export interface Regs {
  pc: string;
  sp: string;
  rax: string;
  /** Page-table base (address space). */
  cr3: string;
}
export const REG_KEYS: (keyof Regs)[] = ['pc', 'sp', 'rax', 'cr3'];

export interface State {
  /** null on the opening step: the program is just running, not yet a stage of the switch. */
  phase: Phase | null;
  kernel: boolean;
  /** Values currently in the CPU. */
  cpu: Regs;
  /** Saved contents of each PCB (null = nothing saved / stale). */
  pcb: [Regs | null, Regs | null];
  state: [PState, PState];
  /** Which process is on the CPU (null while the kernel is between processes). */
  on: 0 | 1 | null;
  /** Microseconds of pure overhead spent so far (nobody’s program is running). */
  overheadUs: number;
  /** True when the TLB had to be (partly) flushed for the new address space. */
  tlbFlushed: boolean;
}

export const COST_US = { save: 0.3, schedule: 0.4, mm: 0.5, load: 0.3 } as const;

const P1: Regs = { pc: '0x4011a0', sp: '0x7ffc1000', rax: '7', cr3: '0xA000' };
const P2: Regs = { pc: '0x401f00', sp: '0x7ffe2000', rax: '99', cr3: '0xB000' };
const SAME_PROCESS_T2: Regs = { pc: '0x401f00', sp: '0x7ffd9000', rax: '99', cr3: '0xA000' };

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const second: Regs = scenario === 'thread' ? SAME_PROCESS_T2 : P2;
  let s: State = {
    phase: null,
    kernel: false,
    cpu: { ...P1 },
    pcb: [null, { ...second }],
    state: ['running', 'ready'],
    on: 0,
    overheadUs: 0,
    tlbFlushed: false,
  };
  const steps: Step<State, StringKey>[] = [
    { state: s, narration: { key: `init.${scenario}` as StringKey }, marks: ['init'] },
  ];
  const sameMm = scenario === 'thread';
  const push = (key: StringKey, mark: string, patch: Partial<State>) => {
    s = { ...s, ...patch };
    steps.push({
      state: s,
      narration: {
        key,
        // Threads switch between T1/T2 and keep their state in a TCB; processes use P1/P2 and a PCB.
        params: {
          cr3: second.cr3,
          scenario,
          from: sameMm ? 'T1' : 'P1',
          to: sameMm ? 'T2' : 'P2',
          block: sameMm ? 'TCB' : 'PCB',
          kind: sameMm ? 'thread' : 'process',
        },
      },
      marks: [mark],
    });
  };
  push(
    scenario === 'io' ? 'step.syscall' : 'step.interrupt',
    scenario === 'io' ? 'syscall' : 'trap',
    {
      phase: 'trap',
      kernel: true,
    },
  );
  if (scenario === 'io') push('step.block', 'block', { state: ['waiting', 'ready'] });
  push('step.saveRegs', 'save', {
    phase: 'save',
    pcb: [{ ...s.cpu }, s.pcb[1]],
    overheadUs: s.overheadUs + COST_US.save,
    state: scenario === 'io' ? ['waiting', 'ready'] : ['ready', 'ready'],
  });
  push('step.choose', 'choose', {
    phase: 'choose',
    on: null,
    overheadUs: s.overheadUs + COST_US.schedule,
  });
  if (sameMm) push('step.sameMm', 'mm-skip', { phase: 'load', tlbFlushed: false });
  else
    push('step.switchMm', 'mm', {
      phase: 'load',
      cpu: { ...s.cpu, cr3: second.cr3 },
      overheadUs: s.overheadUs + COST_US.mm,
      tlbFlushed: true,
    });
  push('step.loadRegs', 'load', {
    phase: 'load',
    cpu: { ...second },
    pcb: [s.pcb[0], null],
    on: 1,
    state: [scenario === 'io' ? 'waiting' : 'ready', 'running'],
    overheadUs: s.overheadUs + COST_US.load,
  });
  push('step.resume', 'resume', { phase: 'resume', kernel: false });
  push(sameMm ? 'step.doneThread' : 'step.done', 'done', {});
  return steps;
}

/** Overhead of the whole switch, excluding the cache and TLB warm-up that follows. */
export const directCostUs = (scenario: ScenarioId) => {
  const t = simulate(scenario).at(-1)!.state.overheadUs;
  return Math.round(t * 10) / 10;
};

/** The direct cost as shown everywhere (cost tab, table, stage): one decimal, so 1.0 not 1. */
export const directCostText = (scenario: ScenarioId) => directCostUs(scenario).toFixed(1);
