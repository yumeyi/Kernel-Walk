import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const METHODS = ['polling', 'interrupt', 'dma'] as const;
export type IoMethod = (typeof METHODS)[number];

export const LIMITS = {
  bytes: { min: 1, max: 16 },
  deviceTime: { min: 1, max: 30 },
  copyCost: { min: 1, max: 5 },
  isrCost: { min: 1, max: 15 },
  dmaSetup: { min: 1, max: 10 },
} as const;

export interface IoMethodsInput {
  bytes: number;
  deviceTime: number;
  copyCost: number;
  isrCost: number;
  dmaSetup: number;
}

export const DEFAULT_INPUT: IoMethodsInput = {
  bytes: 4,
  deviceTime: 10,
  copyCost: 1,
  isrCost: 4,
  dmaSetup: 3,
};

export type CpuKind = 'issue' | 'setup' | 'poll' | 'isr' | 'other';
export type DevKind = 'transfer' | 'dma';

export interface TimelineSegment<K extends string> {
  kind: K;
  start: number;
  end: number;
  byteIndex: number | null;
}

export interface MethodSummary {
  totalTime: number;
  cpuIoTime: number;
  cpuPollTime: number;
  cpuOtherTime: number;
  cpuUtilizationPct: number;
  interrupts: number;
}

export interface MethodTimeline {
  method: IoMethod;
  cpu: readonly TimelineSegment<CpuKind>[];
  device: readonly TimelineSegment<DevKind>[];
  irqTimes: readonly number[];
  summary: MethodSummary;
}

export interface ComparisonResult {
  input: IoMethodsInput;
  timelines: Record<IoMethod, MethodTimeline>;
  maxTime: number;
  bestCpuMethod: IoMethod;
  fastestMethod: IoMethod;
}

export type DeviceStatus = 'idle' | 'busy' | 'done';
export type StepPhase = 'start' | 'issue' | 'setup' | 'poll' | 'device' | 'isr' | 'done';

export interface IoMethodsState {
  method: IoMethod;
  phase: StepPhase;
  time: number;
  deviceStatus: DeviceStatus;
  irqLine: boolean;
  activeByte: number | null;
  bytesIssued: number;
  bytesCompleted: number;
  dmaRemaining: number;
  cpuIoSoFar: number;
  cpuPollSoFar: number;
  cpuOtherSoFar: number;
  interruptsSoFar: number;
  comparison: ComparisonResult;
}

function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalize(raw?: Partial<IoMethodsInput> | null): IoMethodsInput {
  const r = raw ?? {};
  return {
    bytes: clampInt(r.bytes, DEFAULT_INPUT.bytes, LIMITS.bytes.min, LIMITS.bytes.max),
    deviceTime: clampInt(
      r.deviceTime,
      DEFAULT_INPUT.deviceTime,
      LIMITS.deviceTime.min,
      LIMITS.deviceTime.max,
    ),
    copyCost: clampInt(
      r.copyCost,
      DEFAULT_INPUT.copyCost,
      LIMITS.copyCost.min,
      LIMITS.copyCost.max,
    ),
    isrCost: clampInt(r.isrCost, DEFAULT_INPUT.isrCost, LIMITS.isrCost.min, LIMITS.isrCost.max),
    dmaSetup: clampInt(
      r.dmaSetup,
      DEFAULT_INPUT.dmaSetup,
      LIMITS.dmaSetup.min,
      LIMITS.dmaSetup.max,
    ),
  };
}

function buildPollingTimeline(input: IoMethodsInput): MethodTimeline {
  const { bytes, deviceTime, copyCost } = input;
  const cpu: TimelineSegment<CpuKind>[] = [];
  const device: TimelineSegment<DevKind>[] = [];
  let t = 0;

  for (let i = 0; i < bytes; i++) {
    cpu.push({ kind: 'issue', start: t, end: t + copyCost, byteIndex: i });
    t += copyCost;
    cpu.push({ kind: 'poll', start: t, end: t + deviceTime, byteIndex: i });
    device.push({ kind: 'transfer', start: t, end: t + deviceTime, byteIndex: i });
    t += deviceTime;
  }

  const cpuPollTime = bytes * deviceTime;
  return {
    method: 'polling',
    cpu,
    device,
    irqTimes: [],
    summary: {
      totalTime: t,
      cpuIoTime: t,
      cpuPollTime,
      cpuOtherTime: 0,
      cpuUtilizationPct: t > 0 ? 100 : 0,
      interrupts: 0,
    },
  };
}

function buildInterruptTimeline(input: IoMethodsInput): MethodTimeline {
  const { bytes, deviceTime, copyCost, isrCost } = input;
  const cpu: TimelineSegment<CpuKind>[] = [];
  const device: TimelineSegment<DevKind>[] = [];
  const irqTimes: number[] = [];
  let t = 0;

  for (let i = 0; i < bytes; i++) {
    cpu.push({ kind: 'issue', start: t, end: t + copyCost, byteIndex: i });
    t += copyCost;
    cpu.push({ kind: 'other', start: t, end: t + deviceTime, byteIndex: i });
    device.push({ kind: 'transfer', start: t, end: t + deviceTime, byteIndex: i });
    t += deviceTime;
    irqTimes.push(t);
    cpu.push({ kind: 'isr', start: t, end: t + isrCost, byteIndex: i });
    t += isrCost;
  }

  const cpuIoTime = bytes * (copyCost + isrCost);
  const cpuOtherTime = bytes * deviceTime;
  return {
    method: 'interrupt',
    cpu,
    device,
    irqTimes,
    summary: {
      totalTime: t,
      cpuIoTime,
      cpuPollTime: 0,
      cpuOtherTime,
      cpuUtilizationPct: t > 0 ? Math.round((cpuIoTime * 100) / t) : 0,
      interrupts: bytes,
    },
  };
}

function buildDmaTimeline(input: IoMethodsInput): MethodTimeline {
  const { bytes, deviceTime, isrCost, dmaSetup } = input;
  const cpu: TimelineSegment<CpuKind>[] = [];
  const device: TimelineSegment<DevKind>[] = [];
  let t = 0;

  cpu.push({ kind: 'setup', start: t, end: t + dmaSetup, byteIndex: null });
  t += dmaSetup;

  const transferStart = t;
  for (let i = 0; i < bytes; i++) {
    device.push({ kind: 'dma', start: t, end: t + deviceTime, byteIndex: i });
    t += deviceTime;
  }
  cpu.push({ kind: 'other', start: transferStart, end: t, byteIndex: null });

  const irqTime = t;
  cpu.push({ kind: 'isr', start: t, end: t + isrCost, byteIndex: null });
  t += isrCost;

  const cpuIoTime = dmaSetup + isrCost;
  const cpuOtherTime = bytes * deviceTime;
  return {
    method: 'dma',
    cpu,
    device,
    irqTimes: [irqTime],
    summary: {
      totalTime: t,
      cpuIoTime,
      cpuPollTime: 0,
      cpuOtherTime,
      cpuUtilizationPct: t > 0 ? Math.round((cpuIoTime * 100) / t) : 0,
      interrupts: 1,
    },
  };
}

function pickWinner(
  timelines: Record<IoMethod, MethodTimeline>,
  primary: (s: MethodSummary) => number,
  secondary: (s: MethodSummary) => number,
): IoMethod {
  let best: IoMethod = METHODS[0];
  for (const m of METHODS) {
    if (m === best) continue;
    const cand = timelines[m].summary;
    const cur = timelines[best].summary;
    const pDiff = primary(cand) - primary(cur);
    if (pDiff < 0 || (pDiff === 0 && secondary(cand) < secondary(cur))) {
      best = m;
    }
  }
  return best;
}

export function compareMethods(raw?: Partial<IoMethodsInput> | null): ComparisonResult {
  const input = normalize(raw);
  const timelines: Record<IoMethod, MethodTimeline> = {
    polling: buildPollingTimeline(input),
    interrupt: buildInterruptTimeline(input),
    dma: buildDmaTimeline(input),
  };
  const maxTime = Math.max(
    timelines.polling.summary.totalTime,
    timelines.interrupt.summary.totalTime,
    timelines.dma.summary.totalTime,
    1,
  );
  return {
    input,
    timelines,
    maxTime,
    bestCpuMethod: pickWinner(
      timelines,
      (s) => s.cpuIoTime,
      (s) => s.totalTime,
    ),
    fastestMethod: pickWinner(
      timelines,
      (s) => s.totalTime,
      (s) => s.cpuIoTime,
    ),
  };
}

export function simulate(
  rawInput?: Partial<IoMethodsInput> | null,
  rawMethod: IoMethod = 'polling',
): Trace<IoMethodsState, StringKey, string> {
  const method: IoMethod = (METHODS as readonly string[]).includes(rawMethod)
    ? rawMethod
    : 'polling';
  const comparison = compareMethods(rawInput);
  const { bytes, deviceTime, copyCost, isrCost, dmaSetup } = comparison.input;

  const steps: {
    state: IoMethodsState;
    narration: { key: StringKey; params: Record<string, string | number> };
    marks: readonly string[];
  }[] = [];

  const push = (
    patch: Omit<IoMethodsState, 'method' | 'comparison'>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: readonly string[],
  ) => {
    steps.push({
      state: { method, ...patch, comparison },
      narration: { key, params },
      marks,
    });
  };

  push(
    {
      phase: 'start',
      time: 0,
      deviceStatus: 'idle',
      irqLine: false,
      activeByte: null,
      bytesIssued: 0,
      bytesCompleted: 0,
      dmaRemaining: bytes,
      cpuIoSoFar: 0,
      cpuPollSoFar: 0,
      cpuOtherSoFar: 0,
      interruptsSoFar: 0,
    },
    'step.start',
    { method, n: bytes },
    [],
  );

  if (method === 'polling') {
    let t = 0;
    let cpuIo = 0;
    let cpuPoll = 0;
    for (let i = 0; i < bytes; i++) {
      t += copyCost;
      cpuIo += copyCost;
      push(
        {
          phase: 'issue',
          time: t,
          deviceStatus: 'busy',
          irqLine: false,
          activeByte: i,
          bytesIssued: i + 1,
          bytesCompleted: i,
          dmaRemaining: bytes,
          cpuIoSoFar: cpuIo,
          cpuPollSoFar: cpuPoll,
          cpuOtherSoFar: 0,
          interruptsSoFar: 0,
        },
        'step.poll.issue',
        { byte: i, idx: i + 1, total: bytes, cost: copyCost },
        ['poll-loop', 'poll-issue'],
      );

      t += deviceTime;
      cpuIo += deviceTime;
      cpuPoll += deviceTime;
      const isLast = i === bytes - 1;
      push(
        {
          phase: isLast ? 'done' : 'poll',
          time: t,
          deviceStatus: isLast ? 'done' : 'idle',
          irqLine: false,
          activeByte: isLast ? null : i,
          bytesIssued: i + 1,
          bytesCompleted: i + 1,
          dmaRemaining: bytes,
          cpuIoSoFar: cpuIo,
          cpuPollSoFar: cpuPoll,
          cpuOtherSoFar: 0,
          interruptsSoFar: 0,
        },
        isLast ? 'step.poll.drain' : 'step.poll.wait',
        isLast ? { byte: i, deviceTime, totalTime: t } : { byte: i, deviceTime },
        isLast ? ['poll-drain'] : ['poll-wait'],
      );
    }
    return steps;
  }

  if (method === 'interrupt') {
    let t = copyCost;
    let cpuIo = copyCost;
    let cpuOther = 0;
    let irqs = 0;

    push(
      {
        phase: 'issue',
        time: t,
        deviceStatus: 'busy',
        irqLine: false,
        activeByte: 0,
        bytesIssued: 1,
        bytesCompleted: 0,
        dmaRemaining: bytes,
        cpuIoSoFar: cpuIo,
        cpuPollSoFar: 0,
        cpuOtherSoFar: 0,
        interruptsSoFar: 0,
      },
      'step.irq.start',
      { cost: copyCost, total: bytes },
      ['irq-setup', 'irq-issue-first'],
    );

    for (let i = 0; i < bytes; i++) {
      t += deviceTime;
      cpuOther += deviceTime;
      push(
        {
          phase: 'device',
          time: t,
          deviceStatus: 'idle',
          irqLine: false,
          activeByte: i,
          bytesIssued: i + 1,
          bytesCompleted: i + 1,
          dmaRemaining: bytes,
          cpuIoSoFar: cpuIo,
          cpuPollSoFar: 0,
          cpuOtherSoFar: cpuOther,
          interruptsSoFar: irqs,
        },
        'step.irq.sleep',
        { byte: i, deviceTime },
        ['irq-sleep'],
      );

      if (i < bytes - 1) {
        t += isrCost;
        cpuIo += isrCost;
        irqs += 1;
        push(
          {
            phase: 'isr',
            time: t,
            deviceStatus: 'idle',
            irqLine: true,
            activeByte: i,
            bytesIssued: i + 1,
            bytesCompleted: i + 1,
            dmaRemaining: bytes,
            cpuIoSoFar: cpuIo,
            cpuPollSoFar: 0,
            cpuOtherSoFar: cpuOther,
            interruptsSoFar: irqs,
          },
          'step.irq.ack',
          { byte: i, isrCost, irqNum: irqs },
          ['irq-ack', 'irq-check'],
        );

        t += copyCost;
        cpuIo += copyCost;
        push(
          {
            phase: 'issue',
            time: t,
            deviceStatus: 'busy',
            irqLine: false,
            activeByte: i + 1,
            bytesIssued: i + 2,
            bytesCompleted: i + 1,
            dmaRemaining: bytes,
            cpuIoSoFar: cpuIo,
            cpuPollSoFar: 0,
            cpuOtherSoFar: cpuOther,
            interruptsSoFar: irqs,
          },
          'step.irq.next',
          { byte: i + 1, idx: i + 2, total: bytes, copyCost },
          ['irq-issue-next'],
        );
      } else {
        t += isrCost;
        cpuIo += isrCost;
        irqs += 1;
        push(
          {
            phase: 'done',
            time: t,
            deviceStatus: 'done',
            irqLine: true,
            activeByte: null,
            bytesIssued: bytes,
            bytesCompleted: bytes,
            dmaRemaining: bytes,
            cpuIoSoFar: cpuIo,
            cpuPollSoFar: 0,
            cpuOtherSoFar: cpuOther,
            interruptsSoFar: irqs,
          },
          'step.irq.done',
          { byte: i, isrCost, irqNum: irqs, totalTime: t, cpuIoTime: cpuIo },
          ['irq-ack', 'irq-check', 'irq-wake'],
        );
      }
    }
    return steps;
  }

  let t = dmaSetup;
  let cpuIo = dmaSetup;
  let cpuOther = 0;

  push(
    {
      phase: 'setup',
      time: t,
      deviceStatus: 'busy',
      irqLine: false,
      activeByte: null,
      bytesIssued: bytes,
      bytesCompleted: 0,
      dmaRemaining: bytes,
      cpuIoSoFar: cpuIo,
      cpuPollSoFar: 0,
      cpuOtherSoFar: 0,
      interruptsSoFar: 0,
    },
    'step.dma.setup',
    { bytes, dmaSetup },
    ['dma-setup', 'dma-start'],
  );

  for (let i = 0; i < bytes; i++) {
    t += deviceTime;
    cpuOther += deviceTime;
    push(
      {
        phase: 'device',
        time: t,
        deviceStatus: i < bytes - 1 ? 'busy' : 'idle',
        irqLine: false,
        activeByte: i,
        bytesIssued: bytes,
        bytesCompleted: i + 1,
        dmaRemaining: bytes - 1 - i,
        cpuIoSoFar: cpuIo,
        cpuPollSoFar: 0,
        cpuOtherSoFar: cpuOther,
        interruptsSoFar: 0,
      },
      'step.dma.transfer',
      { byte: i, idx: i + 1, total: bytes, deviceTime, remaining: bytes - 1 - i },
      ['dma-sleep'],
    );
  }

  t += isrCost;
  cpuIo += isrCost;
  push(
    {
      phase: 'done',
      time: t,
      deviceStatus: 'done',
      irqLine: true,
      activeByte: null,
      bytesIssued: bytes,
      bytesCompleted: bytes,
      dmaRemaining: 0,
      cpuIoSoFar: cpuIo,
      cpuPollSoFar: 0,
      cpuOtherSoFar: cpuOther,
      interruptsSoFar: 1,
    },
    'step.dma.done',
    { bytes, isrCost, totalTime: t, cpuIoTime: cpuIo },
    ['dma-ack', 'dma-wake', 'dma-unmap'],
  );

  return steps;
}
