import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['load', 'device', 'dma'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];
export type Part = 'cpu' | 'cache' | 'bus' | 'mem' | 'ctrl' | 'dev';
export const PARTS: Part[] = ['cpu', 'cache', 'bus', 'mem', 'ctrl', 'dev'];
export type Phase = 'issue' | 'transfer' | 'complete';
export const PHASES: Phase[] = ['issue', 'transfer', 'complete'];

export interface State {
  phase: Phase;
  /** Parts that are doing something in this step. */
  active: Part[];
  /** What is travelling on the bus, if anything. */
  moving: string | null;
  /** Blocks in the controller’s local buffer / in main memory (0–4). */
  buffer: number;
  memory: number;
  /** True while the CPU is free to run other programs. */
  cpuFree: boolean;
  /** Where the interrupt line is raised. */
  irq: boolean;
}

interface Scripted {
  key: StringKey;
  mark: string;
  phase: Phase;
  active: Part[];
  moving?: string;
  buffer?: number;
  memory?: number;
  cpuFree?: boolean;
  irq?: boolean;
}

const SCRIPTS: Record<ScenarioId, Scripted[]> = {
  load: [
    { key: 'load.issue', mark: 'load', phase: 'issue', active: ['cpu'] },
    { key: 'load.cache', mark: 'cache', phase: 'issue', active: ['cpu', 'cache'] },
    {
      key: 'load.addr',
      mark: 'bus',
      phase: 'transfer',
      active: ['cpu', 'bus', 'mem'],
      moving: 'address',
    },
    {
      key: 'load.data',
      mark: 'bus',
      phase: 'transfer',
      active: ['bus', 'mem', 'cache'],
      moving: 'data',
    },
    { key: 'load.done', mark: 'load', phase: 'complete', active: ['cpu', 'cache'] },
  ],
  device: [
    {
      key: 'device.cmd',
      mark: 'cmd',
      phase: 'issue',
      active: ['cpu', 'bus', 'ctrl'],
      moving: 'command',
    },
    { key: 'device.free', mark: 'other', phase: 'issue', active: ['cpu'], cpuFree: true },
    {
      key: 'device.fill1',
      mark: 'devwork',
      phase: 'transfer',
      active: ['dev', 'ctrl'],
      buffer: 2,
      cpuFree: true,
    },
    {
      key: 'device.fill2',
      mark: 'devwork',
      phase: 'transfer',
      active: ['dev', 'ctrl'],
      buffer: 4,
      cpuFree: true,
    },
    {
      key: 'device.irq',
      mark: 'irq',
      phase: 'transfer',
      active: ['ctrl', 'cpu'],
      buffer: 4,
      irq: true,
    },
    {
      key: 'device.copy1',
      mark: 'copy',
      // moving the data into RAM is the transfer, whoever does it (here the CPU, with DMA the controller)
      phase: 'transfer',
      active: ['cpu', 'bus', 'ctrl', 'mem'],
      moving: 'data',
      buffer: 4,
      memory: 2,
    },
    {
      key: 'device.copy2',
      mark: 'copy',
      // moving the data into RAM is the transfer, whoever does it (here the CPU, with DMA the controller)
      phase: 'transfer',
      active: ['cpu', 'bus', 'ctrl', 'mem'],
      moving: 'data',
      buffer: 4,
      memory: 4,
    },
    {
      key: 'device.done',
      mark: 'other',
      phase: 'complete',
      active: ['cpu'],
      buffer: 4,
      memory: 4,
      cpuFree: true,
    },
  ],
  dma: [
    {
      key: 'dma.setup',
      mark: 'dma-setup',
      phase: 'issue',
      active: ['cpu', 'bus', 'ctrl'],
      moving: 'command',
    },
    { key: 'dma.free', mark: 'dma-other', phase: 'issue', active: ['cpu'], cpuFree: true },
    {
      key: 'dma.fill',
      mark: 'devwork',
      phase: 'transfer',
      active: ['dev', 'ctrl'],
      buffer: 4,
      cpuFree: true,
    },
    {
      key: 'dma.move1',
      mark: 'dma',
      phase: 'transfer',
      active: ['ctrl', 'bus', 'mem'],
      moving: 'data',
      buffer: 4,
      memory: 2,
      cpuFree: true,
    },
    {
      key: 'dma.move2',
      mark: 'dma',
      phase: 'transfer',
      active: ['ctrl', 'bus', 'mem'],
      moving: 'data',
      buffer: 4,
      memory: 4,
      cpuFree: true,
    },
    {
      key: 'dma.irq',
      mark: 'dma-irq',
      phase: 'complete',
      active: ['ctrl', 'cpu'],
      buffer: 4,
      memory: 4,
      irq: true,
    },
    {
      key: 'dma.done',
      mark: 'dma-done',
      phase: 'complete',
      active: ['cpu'],
      buffer: 4,
      memory: 4,
      // still in the interrupt handler (wake_up_reader), so the CPU is not free yet
    },
  ],
};

export function simulate(scenario: ScenarioId): Trace<State, StringKey> {
  const steps: Step<State, StringKey>[] = [
    {
      state: {
        phase: 'issue',
        active: [],
        moving: null,
        buffer: 0,
        memory: 0,
        cpuFree: false,
        irq: false,
      },
      narration: { key: `init.${scenario}` as StringKey },
      // an ordinary load involves no driver, so its first step highlights nothing
      marks: scenario === 'load' ? [] : ['init'],
    },
  ];
  let prev = steps[0]!.state;
  for (const s of SCRIPTS[scenario]) {
    const state: State = {
      phase: s.phase,
      active: s.active,
      moving: s.moving ?? null,
      buffer: s.buffer ?? prev.buffer,
      memory: s.memory ?? prev.memory,
      cpuFree: s.cpuFree ?? false,
      irq: s.irq ?? false,
    };
    steps.push({ state, narration: { key: s.key }, marks: [s.mark] });
    prev = state;
  }
  return steps;
}
