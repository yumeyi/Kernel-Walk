import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const SCENARIOS = ['dma-miss', 'cache-hit', 'device-error'] as const;
export type ScenarioId = (typeof SCENARIOS)[number];

export const PHASES = [
  'syscall',
  'kernel',
  'driver',
  'block',
  'device',
  'irq',
  'wakeup',
  'finish',
  'return',
] as const;
export type Phase = (typeof PHASES)[number];

export type LayerId = 'user' | 'kernel' | 'driver' | 'hardware';

export type ArrowId =
  | 'down-syscall'
  | 'down-driver'
  | 'down-mmio'
  | 'dma-ram'
  | 'up-irq'
  | 'up-wake'
  | 'up-sysret'
  | 'up-hit';

/** `interrupted`: still the current process, but the CPU is running an ISR on its behalf for now. */
export type ProcState = 'running' | 'ready' | 'blocked' | 'interrupted';
export type IrqState = 'idle' | 'in-service';
export type DmaState = 'idle' | 'active' | 'done' | 'abort';
export type CacheState = 'unchecked' | 'miss' | 'hit' | 'cached';
export type CtrlStatus = 'IDLE' | 'BUSY' | 'OK' | 'ERR';
export type UserBufState = 'empty' | 'filled' | 'unchanged';

export interface ScenarioSummary {
  steps: number;
  modeSwitches: number;
  contextSwitches: number;
  dmaTransfers: number;
  cpuCopies: number;
  returnVal: string;
}

export const SUMMARY_BY_SCENARIO: Record<ScenarioId, ScenarioSummary> = {
  'dma-miss': {
    steps: 10,
    modeSwitches: 4,
    contextSwitches: 2,
    dmaTransfers: 1,
    cpuCopies: 1,
    returnVal: '4096',
  },
  'cache-hit': {
    steps: 4,
    modeSwitches: 2,
    contextSwitches: 0,
    dmaTransfers: 0,
    cpuCopies: 1,
    returnVal: '4096',
  },
  'device-error': {
    steps: 9,
    modeSwitches: 4,
    contextSwitches: 2,
    dmaTransfers: 0,
    cpuCopies: 0,
    returnVal: '-1 (EIO)',
  },
};

export interface LifecycleState {
  scenario: ScenarioId;
  phase: Phase;
  activeLayer: LayerId;
  activeArrow: ArrowId | null;
  cpuMode: 'user' | 'kernel';
  cpuContext: 'p1-user' | 'p1-kernel' | 'p2-user' | 'isr';
  p1State: ProcState;
  p2State: ProcState;
  blockNum: number;
  cacheState: CacheState;
  ctrlStatus: CtrlStatus;
  dmaState: DmaState;
  irqState: IrqState;
  userBufState: UserBufState;
  returnVal: string;
  isError: boolean;
  modeSwitches: number;
  contextSwitches: number;
  dmaTransfers: number;
  cpuCopies: number;
  summary: Readonly<Record<ScenarioId, ScenarioSummary>>;
}

function buildDmaMiss(): Trace<LifecycleState, StringKey> {
  const blk = 42;
  const base = (phase: Phase, overrides: Partial<LifecycleState>): LifecycleState => ({
    scenario: 'dma-miss',
    phase,
    activeLayer: 'user',
    activeArrow: null,
    cpuMode: 'user',
    cpuContext: 'p1-user',
    p1State: 'running',
    p2State: 'ready',
    blockNum: blk,
    cacheState: 'unchecked',
    ctrlStatus: 'IDLE',
    dmaState: 'idle',
    irqState: 'idle',
    userBufState: 'empty',
    returnVal: '—',
    isError: false,
    modeSwitches: 0,
    contextSwitches: 0,
    dmaTransfers: 0,
    cpuCopies: 0,
    summary: SUMMARY_BY_SCENARIO,
    ...overrides,
  });

  return [
    {
      state: base('syscall', {}),
      narration: { key: 'dmamiss.call', params: { blk } },
      marks: ['user-call'],
    },
    {
      state: base('kernel', {
        activeLayer: 'kernel',
        activeArrow: 'down-syscall',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'miss',
        modeSwitches: 1,
      }),
      narration: { key: 'dmamiss.lookup', params: { blk } },
      marks: ['kern-lookup', 'kern-cache'],
    },
    {
      state: base('kernel', {
        activeLayer: 'kernel',
        activeArrow: 'down-driver',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'miss',
        modeSwitches: 1,
      }),
      narration: { key: 'dmamiss.submit', params: { blk } },
      marks: ['kern-miss', 'kern-submit'],
    },
    {
      state: base('driver', {
        activeLayer: 'driver',
        activeArrow: 'down-mmio',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'miss',
        ctrlStatus: 'BUSY',
        modeSwitches: 1,
      }),
      narration: { key: 'dmamiss.driver', params: { blk } },
      marks: ['drv-dma', 'drv-mmio'],
    },
    {
      state: base('block', {
        activeLayer: 'user',
        activeArrow: null,
        cpuMode: 'user',
        cpuContext: 'p2-user',
        p1State: 'blocked',
        p2State: 'running',
        cacheState: 'miss',
        ctrlStatus: 'BUSY',
        modeSwitches: 2,
        contextSwitches: 1,
      }),
      narration: { key: 'dmamiss.block', params: { blk } },
      marks: ['kern-sleep'],
    },
    {
      state: base('device', {
        activeLayer: 'hardware',
        activeArrow: 'dma-ram',
        cpuMode: 'user',
        cpuContext: 'p2-user',
        p1State: 'blocked',
        p2State: 'running',
        cacheState: 'miss',
        ctrlStatus: 'BUSY',
        dmaState: 'active',
        modeSwitches: 2,
        contextSwitches: 1,
        dmaTransfers: 1,
      }),
      narration: { key: 'dmamiss.dma', params: { blk } },
      marks: ['hw-dma'],
    },
    {
      state: base('irq', {
        activeLayer: 'driver',
        activeArrow: 'up-irq',
        cpuMode: 'kernel',
        cpuContext: 'isr',
        p1State: 'blocked',
        p2State: 'interrupted',
        cacheState: 'miss',
        ctrlStatus: 'OK',
        dmaState: 'done',
        irqState: 'in-service',
        modeSwitches: 3,
        contextSwitches: 1,
        dmaTransfers: 1,
      }),
      narration: { key: 'dmamiss.irq', params: { blk } },
      // the ISR records the status (no error here) on every completion
      marks: ['isr-status', 'isr-err', 'isr-eoi'],
    },
    {
      state: base('wakeup', {
        activeLayer: 'kernel',
        activeArrow: 'up-wake',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'cached',
        ctrlStatus: 'OK',
        dmaState: 'done',
        irqState: 'idle',
        modeSwitches: 3,
        contextSwitches: 2,
        dmaTransfers: 1,
      }),
      narration: { key: 'dmamiss.wakeup', params: { blk } },
      marks: ['isr-wake', 'kern-check', 'kern-insert'],
    },
    {
      state: base('finish', {
        activeLayer: 'kernel',
        activeArrow: null,
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'cached',
        ctrlStatus: 'OK',
        dmaState: 'done',
        userBufState: 'filled',
        returnVal: '4096',
        modeSwitches: 3,
        contextSwitches: 2,
        dmaTransfers: 1,
        cpuCopies: 1,
      }),
      narration: { key: 'dmamiss.copy', params: { blk } },
      marks: ['miss-copy', 'miss-ret'],
    },
    {
      state: base('return', {
        activeLayer: 'user',
        activeArrow: 'up-sysret',
        cpuMode: 'user',
        cpuContext: 'p1-user',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'cached',
        ctrlStatus: 'OK',
        dmaState: 'done',
        userBufState: 'filled',
        returnVal: '4096',
        modeSwitches: 4,
        contextSwitches: 2,
        dmaTransfers: 1,
        cpuCopies: 1,
      }),
      narration: { key: 'dmamiss.return', params: { blk } },
      marks: ['user-ret'],
    },
  ];
}

function buildCacheHit(): Trace<LifecycleState, StringKey> {
  const blk = 42;
  const base = (phase: Phase, overrides: Partial<LifecycleState>): LifecycleState => ({
    scenario: 'cache-hit',
    phase,
    activeLayer: 'user',
    activeArrow: null,
    cpuMode: 'user',
    cpuContext: 'p1-user',
    p1State: 'running',
    p2State: 'ready',
    blockNum: blk,
    cacheState: 'unchecked',
    ctrlStatus: 'IDLE',
    dmaState: 'idle',
    irqState: 'idle',
    userBufState: 'empty',
    returnVal: '—',
    isError: false,
    modeSwitches: 0,
    contextSwitches: 0,
    dmaTransfers: 0,
    cpuCopies: 0,
    summary: SUMMARY_BY_SCENARIO,
    ...overrides,
  });

  return [
    {
      state: base('syscall', {}),
      narration: { key: 'hit.call', params: { blk } },
      marks: ['user-call'],
    },
    {
      state: base('kernel', {
        activeLayer: 'kernel',
        activeArrow: 'down-syscall',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'hit',
        modeSwitches: 1,
      }),
      narration: { key: 'hit.lookup', params: { blk } },
      marks: ['kern-lookup', 'kern-cache', 'kern-hit'],
    },
    {
      state: base('finish', {
        activeLayer: 'kernel',
        activeArrow: null,
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'hit',
        userBufState: 'filled',
        returnVal: '4096',
        modeSwitches: 1,
        cpuCopies: 1,
      }),
      narration: { key: 'hit.copy', params: { blk } },
      marks: ['hit-copy', 'hit-ret'],
    },
    {
      state: base('return', {
        activeLayer: 'user',
        activeArrow: 'up-hit',
        cpuMode: 'user',
        cpuContext: 'p1-user',
        cacheState: 'hit',
        userBufState: 'filled',
        returnVal: '4096',
        modeSwitches: 2,
        cpuCopies: 1,
      }),
      narration: { key: 'hit.return', params: { blk } },
      marks: ['user-ret'],
    },
  ];
}

function buildDeviceError(): Trace<LifecycleState, StringKey> {
  const blk = 99;
  const base = (phase: Phase, overrides: Partial<LifecycleState>): LifecycleState => ({
    scenario: 'device-error',
    phase,
    activeLayer: 'user',
    activeArrow: null,
    cpuMode: 'user',
    cpuContext: 'p1-user',
    p1State: 'running',
    p2State: 'ready',
    blockNum: blk,
    cacheState: 'unchecked',
    ctrlStatus: 'IDLE',
    dmaState: 'idle',
    irqState: 'idle',
    userBufState: 'empty',
    returnVal: '—',
    isError: false,
    modeSwitches: 0,
    contextSwitches: 0,
    dmaTransfers: 0,
    cpuCopies: 0,
    summary: SUMMARY_BY_SCENARIO,
    ...overrides,
  });

  return [
    {
      state: base('syscall', {}),
      narration: { key: 'err.call', params: { blk } },
      marks: ['user-call'],
    },
    {
      state: base('kernel', {
        activeLayer: 'kernel',
        activeArrow: 'down-syscall',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'miss',
        modeSwitches: 1,
      }),
      narration: { key: 'err.lookup', params: { blk } },
      marks: ['kern-lookup', 'kern-cache', 'kern-miss', 'kern-submit'],
    },
    {
      state: base('driver', {
        activeLayer: 'driver',
        activeArrow: 'down-mmio',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        cacheState: 'miss',
        ctrlStatus: 'BUSY',
        modeSwitches: 1,
      }),
      narration: { key: 'err.driver', params: { blk } },
      marks: ['drv-dma', 'drv-mmio'],
    },
    {
      state: base('block', {
        activeLayer: 'user',
        activeArrow: null,
        cpuMode: 'user',
        cpuContext: 'p2-user',
        p1State: 'blocked',
        p2State: 'running',
        cacheState: 'miss',
        ctrlStatus: 'BUSY',
        modeSwitches: 2,
        contextSwitches: 1,
      }),
      narration: { key: 'err.block', params: { blk } },
      marks: ['kern-sleep'],
    },
    {
      state: base('device', {
        activeLayer: 'hardware',
        activeArrow: 'dma-ram',
        cpuMode: 'user',
        cpuContext: 'p2-user',
        p1State: 'blocked',
        p2State: 'running',
        cacheState: 'miss',
        ctrlStatus: 'ERR',
        dmaState: 'abort',
        isError: true,
        modeSwitches: 2,
        contextSwitches: 1,
      }),
      narration: { key: 'err.fault', params: { blk } },
      marks: ['hw-fault'],
    },
    {
      state: base('irq', {
        activeLayer: 'driver',
        activeArrow: 'up-irq',
        cpuMode: 'kernel',
        cpuContext: 'isr',
        p1State: 'blocked',
        p2State: 'interrupted',
        cacheState: 'miss',
        ctrlStatus: 'ERR',
        dmaState: 'abort',
        irqState: 'in-service',
        isError: true,
        modeSwitches: 3,
        contextSwitches: 1,
      }),
      narration: { key: 'err.irq', params: { blk } },
      marks: ['isr-status', 'isr-err', 'isr-eoi'],
    },
    {
      state: base('wakeup', {
        activeLayer: 'kernel',
        activeArrow: 'up-wake',
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'miss',
        ctrlStatus: 'ERR',
        dmaState: 'abort',
        irqState: 'idle',
        isError: true,
        modeSwitches: 3,
        contextSwitches: 2,
      }),
      narration: { key: 'err.wakeup', params: { blk } },
      marks: ['isr-wake', 'kern-check'],
    },
    {
      state: base('finish', {
        activeLayer: 'kernel',
        activeArrow: null,
        cpuMode: 'kernel',
        cpuContext: 'p1-kernel',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'miss',
        ctrlStatus: 'ERR',
        dmaState: 'abort',
        userBufState: 'unchanged',
        // still in the kernel: sys_read() returns -EIO; the user sees -1 / errno after the exit
        returnVal: '-EIO',
        isError: true,
        modeSwitches: 3,
        contextSwitches: 2,
      }),
      narration: { key: 'err.retErr', params: { blk } },
      marks: ['kern-ret-err'],
    },
    {
      state: base('return', {
        activeLayer: 'user',
        activeArrow: 'up-sysret',
        cpuMode: 'user',
        cpuContext: 'p1-user',
        p1State: 'running',
        p2State: 'ready',
        cacheState: 'miss',
        ctrlStatus: 'ERR',
        dmaState: 'abort',
        userBufState: 'unchanged',
        returnVal: '-1 (EIO)',
        isError: true,
        modeSwitches: 4,
        contextSwitches: 2,
      }),
      narration: { key: 'err.return', params: { blk } },
      marks: ['user-ret'],
    },
  ];
}

export function simulate(scenario: ScenarioId): Trace<LifecycleState, StringKey> {
  const safe: ScenarioId = SCENARIOS.includes(scenario) ? scenario : 'dma-miss';
  if (safe === 'cache-hit') return buildCacheHit();
  if (safe === 'device-error') return buildDeviceError();
  return buildDmaMiss();
}
