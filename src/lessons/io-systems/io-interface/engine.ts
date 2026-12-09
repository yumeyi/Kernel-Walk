import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const MODES = ['blocking', 'nonblocking', 'async', 'vectored'] as const;
export type IoMode = (typeof MODES)[number];

export const IO_MODELS = ['blocking', 'nonblocking', 'async'] as const;
export type IoModel = (typeof IO_MODELS)[number];

export const LIMITS = {
  deviceWait: { min: 0, max: 30 },
  copyTime: { min: 1, max: 8 },
  syscallCost: { min: 1, max: 4 },
  pollInterval: { min: 1, max: 10 },
  appWork: { min: 0, max: 30 },
  buffers: { min: 2, max: 6 },
} as const;

export interface IoInterfaceInput {
  deviceWait: number;
  copyTime: number;
  syscallCost: number;
  pollInterval: number;
  appWork: number;
  buffers: number;
}

export const DEFAULT_INPUT: IoInterfaceInput = {
  deviceWait: 12,
  copyTime: 2,
  syscallCost: 1,
  pollInterval: 4,
  appWork: 12,
  buffers: 4,
};

export type AppSegKind = 'syscall' | 'blocked' | 'copy-wait' | 'work' | 'idle';
export type KernSegKind = 'device' | 'copy';

export interface Segment<K extends string> {
  kind: K;
  start: number;
  end: number;
  bufIndex?: number;
}

export interface IoModelSummary {
  model: IoModel;
  totalTime: number;
  ioCompleteTime: number;
  ioBlockTime: number;
  syscalls: number;
  eagainCount: number;
  overlappedWork: number;
}

export interface IoModelTimeline {
  model: IoModel;
  app: readonly Segment<AppSegKind>[];
  kernel: readonly Segment<KernSegKind>[];
  eagainTimes: readonly number[];
  doneTime: number;
  summary: IoModelSummary;
}

export interface VectoredSummary {
  separateTime: number;
  vectoredTime: number;
  separateSyscalls: number;
  vectoredSyscalls: number;
  syscallsSaved: number;
  timeSaved: number;
}

export interface VectoredComparison {
  separate: readonly Segment<'syscall' | 'copy'>[];
  vectored: readonly Segment<'syscall' | 'copy'>[];
  maxTime: number;
  summary: VectoredSummary;
}

export interface ComparisonResult {
  input: IoInterfaceInput;
  models: Record<IoModel, IoModelTimeline>;
  modelsMaxTime: number;
  /** Every model with the shortest total time (more than one on a tie). */
  fastestModels: IoModel[];
  vectored: VectoredComparison;
}

export type ThreadState = 'running' | 'blocked' | 'done';
export type LastReturn = 'none' | 'eagain' | 'queued' | 'bytes';
export type StepPhase =
  'start' | 'syscall' | 'blocked' | 'eagain' | 'work' | 'copy' | 'gather' | 'done';

export interface IoInterfaceState {
  mode: IoMode;
  phase: StepPhase;
  time: number;
  threadState: ThreadState;
  lastReturn: LastReturn;
  syscallsSoFar: number;
  eagainSoFar: number;
  appWorkDone: number;
  activeBuffer: number | null;
  buffersGathered: number;
  comparison: ComparisonResult;
}

function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalize(raw?: Partial<IoInterfaceInput> | null): IoInterfaceInput {
  const r = raw ?? {};
  return {
    deviceWait: clampInt(
      r.deviceWait,
      DEFAULT_INPUT.deviceWait,
      LIMITS.deviceWait.min,
      LIMITS.deviceWait.max,
    ),
    copyTime: clampInt(
      r.copyTime,
      DEFAULT_INPUT.copyTime,
      LIMITS.copyTime.min,
      LIMITS.copyTime.max,
    ),
    syscallCost: clampInt(
      r.syscallCost,
      DEFAULT_INPUT.syscallCost,
      LIMITS.syscallCost.min,
      LIMITS.syscallCost.max,
    ),
    pollInterval: clampInt(
      r.pollInterval,
      DEFAULT_INPUT.pollInterval,
      LIMITS.pollInterval.min,
      LIMITS.pollInterval.max,
    ),
    appWork: clampInt(r.appWork, DEFAULT_INPUT.appWork, LIMITS.appWork.min, LIMITS.appWork.max),
    buffers: clampInt(r.buffers, DEFAULT_INPUT.buffers, LIMITS.buffers.min, LIMITS.buffers.max),
  };
}

function buildBlockingTimeline(input: IoInterfaceInput): IoModelTimeline {
  const { deviceWait, copyTime, syscallCost, appWork } = input;
  const app: Segment<AppSegKind>[] = [];
  const kernel: Segment<KernSegKind>[] = [];
  let t = 0;

  app.push({ kind: 'syscall', start: t, end: t + syscallCost });
  t += syscallCost;

  if (deviceWait > 0) {
    app.push({ kind: 'blocked', start: t, end: t + deviceWait });
    kernel.push({ kind: 'device', start: t, end: t + deviceWait });
    t += deviceWait;
  }

  app.push({ kind: 'copy-wait', start: t, end: t + copyTime });
  kernel.push({ kind: 'copy', start: t, end: t + copyTime });
  t += copyTime;

  const ioCompleteTime = t;
  if (appWork > 0) {
    app.push({ kind: 'work', start: t, end: t + appWork });
    t += appWork;
  }

  return {
    model: 'blocking',
    app,
    kernel,
    eagainTimes: [],
    doneTime: ioCompleteTime,
    summary: {
      model: 'blocking',
      totalTime: t,
      ioCompleteTime,
      ioBlockTime: deviceWait + copyTime,
      syscalls: 1,
      eagainCount: 0,
      overlappedWork: 0,
    },
  };
}

function buildNonblockingTimeline(input: IoInterfaceInput): IoModelTimeline {
  const { deviceWait, copyTime, syscallCost, pollInterval, appWork } = input;
  const app: Segment<AppSegKind>[] = [];
  const kernel: Segment<KernSegKind>[] = [];
  const eagainTimes: number[] = [];

  const readyAt = deviceWait === 0 ? 0 : syscallCost + deviceWait;
  if (deviceWait > 0) {
    kernel.push({ kind: 'device', start: syscallCost, end: readyAt });
  }

  let t = 0;
  let workLeft = appWork;
  let syscalls = 0;
  let eagainCount = 0;
  let overlappedWork = 0;
  let ioCompleteTime = 0;

  for (;;) {
    const callStart = t;
    app.push({ kind: 'syscall', start: t, end: t + syscallCost });
    t += syscallCost;
    syscalls += 1;

    if (callStart >= readyAt) {
      app.push({ kind: 'copy-wait', start: t, end: t + copyTime });
      kernel.push({ kind: 'copy', start: t, end: t + copyTime });
      t += copyTime;
      ioCompleteTime = t;
      break;
    }

    eagainCount += 1;
    eagainTimes.push(t);

    const workSlice = Math.min(workLeft, pollInterval);
    if (workSlice > 0) {
      app.push({ kind: 'work', start: t, end: t + workSlice });
      workLeft -= workSlice;
      overlappedWork += workSlice;
      t += workSlice;
    }
    const idleSlice = pollInterval - workSlice;
    if (idleSlice > 0) {
      app.push({ kind: 'idle', start: t, end: t + idleSlice });
      t += idleSlice;
    }
  }

  if (workLeft > 0) {
    app.push({ kind: 'work', start: t, end: t + workLeft });
    t += workLeft;
  }

  return {
    model: 'nonblocking',
    app,
    kernel,
    eagainTimes,
    doneTime: ioCompleteTime,
    summary: {
      model: 'nonblocking',
      totalTime: t,
      ioCompleteTime,
      ioBlockTime: copyTime,
      syscalls,
      eagainCount,
      overlappedWork,
    },
  };
}

function buildAsyncTimeline(input: IoInterfaceInput): IoModelTimeline {
  const { deviceWait, copyTime, syscallCost, appWork } = input;
  const app: Segment<AppSegKind>[] = [];
  const kernel: Segment<KernSegKind>[] = [];

  app.push({ kind: 'syscall', start: 0, end: syscallCost });

  let kt = syscallCost;
  if (deviceWait > 0) {
    kernel.push({ kind: 'device', start: kt, end: kt + deviceWait });
    kt += deviceWait;
  }
  kernel.push({ kind: 'copy', start: kt, end: kt + copyTime });
  kt += copyTime;
  const ioCompleteTime = kt;

  let at = syscallCost;
  if (appWork > 0) {
    app.push({ kind: 'work', start: at, end: at + appWork });
    at += appWork;
  }
  const overlappedWork = Math.min(appWork, deviceWait + copyTime);
  // Out of work before the I/O is done: the thread sleeps in aio_suspend() until it completes.
  const ioBlockTime = Math.max(0, ioCompleteTime - at);
  if (at < ioCompleteTime) {
    app.push({ kind: 'blocked', start: at, end: ioCompleteTime });
    at = ioCompleteTime;
  }

  return {
    model: 'async',
    app,
    kernel,
    eagainTimes: [],
    doneTime: ioCompleteTime,
    summary: {
      model: 'async',
      totalTime: Math.max(at, ioCompleteTime),
      ioCompleteTime,
      ioBlockTime,
      syscalls: 1,
      eagainCount: 0,
      overlappedWork,
    },
  };
}

function buildVectoredComparison(input: IoInterfaceInput): VectoredComparison {
  const { buffers, syscallCost, copyTime } = input;
  const separate: Segment<'syscall' | 'copy'>[] = [];
  const vectored: Segment<'syscall' | 'copy'>[] = [];

  let st = 0;
  for (let i = 0; i < buffers; i++) {
    separate.push({ kind: 'syscall', start: st, end: st + syscallCost, bufIndex: i });
    st += syscallCost;
    separate.push({ kind: 'copy', start: st, end: st + copyTime, bufIndex: i });
    st += copyTime;
  }

  let vt = 0;
  vectored.push({ kind: 'syscall', start: vt, end: vt + syscallCost });
  vt += syscallCost;
  for (let i = 0; i < buffers; i++) {
    vectored.push({ kind: 'copy', start: vt, end: vt + copyTime, bufIndex: i });
    vt += copyTime;
  }

  return {
    separate,
    vectored,
    maxTime: Math.max(st, vt, 1),
    summary: {
      separateTime: st,
      vectoredTime: vt,
      separateSyscalls: buffers,
      vectoredSyscalls: 1,
      syscallsSaved: buffers - 1,
      timeSaved: st - vt,
    },
  };
}

function fastestModels(models: Record<IoModel, IoModelTimeline>): IoModel[] {
  const best = Math.min(...IO_MODELS.map((m) => models[m].summary.totalTime));
  return IO_MODELS.filter((m) => models[m].summary.totalTime === best);
}

export interface IoOptions {
  /**
   * The file is a regular (disk) file: O_NONBLOCK has no effect on it, so a non-blocking read()
   * that misses the page cache still sleeps exactly like a blocking one (read(2), open(2)).
   */
  regularFile?: boolean;
}

/** Non-blocking read() on a regular file: the blocking timeline, under the non-blocking label. */
function regularFileNonblocking(input: IoInterfaceInput): IoModelTimeline {
  const b = buildBlockingTimeline(input);
  return { ...b, model: 'nonblocking', summary: { ...b.summary, model: 'nonblocking' } };
}

export function compareMethods(
  raw?: Partial<IoInterfaceInput> | null,
  options: IoOptions = {},
): ComparisonResult {
  const input = normalize(raw);
  const models: Record<IoModel, IoModelTimeline> = {
    blocking: buildBlockingTimeline(input),
    nonblocking: options.regularFile
      ? regularFileNonblocking(input)
      : buildNonblockingTimeline(input),
    async: buildAsyncTimeline(input),
  };
  const modelsMaxTime = Math.max(
    models.blocking.summary.totalTime,
    models.nonblocking.summary.totalTime,
    models.async.summary.totalTime,
    1,
  );
  return {
    input,
    models,
    modelsMaxTime,
    fastestModels: fastestModels(models),
    vectored: buildVectoredComparison(input),
  };
}

export function simulate(
  rawInput?: Partial<IoInterfaceInput> | null,
  rawMode: IoMode = 'blocking',
  options: IoOptions = {},
): Trace<IoInterfaceState, StringKey, string> {
  const mode: IoMode = (MODES as readonly string[]).includes(rawMode) ? rawMode : 'blocking';
  const comparison = compareMethods(rawInput, options);
  const { deviceWait, copyTime, syscallCost, pollInterval, appWork, buffers } = comparison.input;

  const steps: {
    state: IoInterfaceState;
    narration: { key: StringKey; params: Record<string, string | number> };
    marks: readonly string[];
  }[] = [];

  const push = (
    patch: Omit<IoInterfaceState, 'mode' | 'comparison'>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: readonly string[],
  ) => {
    steps.push({
      state: { mode, ...patch, comparison },
      narration: { key, params },
      marks,
    });
  };

  push(
    {
      phase: 'start',
      time: 0,
      threadState: 'running',
      lastReturn: 'none',
      syscallsSoFar: 0,
      eagainSoFar: 0,
      appWorkDone: 0,
      activeBuffer: null,
      buffersGathered: 0,
    },
    'step.start',
    { mode },
    [],
  );

  if (mode === 'blocking') {
    const sum = comparison.models.blocking.summary;
    let t = syscallCost;
    push(
      {
        phase: 'syscall',
        time: t,
        threadState: 'running',
        lastReturn: 'none',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: null,
        buffersGathered: 0,
      },
      'step.blk.call',
      { syscallCost },
      ['blk-call'],
    );

    if (deviceWait > 0) {
      t += deviceWait;
      push(
        {
          phase: 'blocked',
          time: t,
          threadState: 'blocked',
          lastReturn: 'none',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: 0,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.blk.sleep',
        { deviceWait },
        ['blk-sleep'],
      );
    }

    t += copyTime;
    const doneAtCopy = appWork === 0;
    push(
      {
        phase: doneAtCopy ? 'done' : 'copy',
        time: t,
        threadState: doneAtCopy ? 'done' : 'running',
        lastReturn: 'bytes',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: null,
        buffersGathered: 0,
      },
      // the last step when no work is left: it carries the total (Fix16 L-U18-02); data that is
      // already buffered does not "arrive" (L-U18-04)
      deviceWait > 0
        ? doneAtCopy
          ? 'step.blk.copyDone'
          : 'step.blk.copy'
        : doneAtCopy
          ? 'step.blk.copyBufferedDone'
          : 'step.blk.copyBuffered',
      { copyTime, totalTime: sum.totalTime },
      ['blk-copy', 'blk-return'],
    );

    if (appWork > 0) {
      t += appWork;
      push(
        {
          phase: 'done',
          time: t,
          threadState: 'done',
          lastReturn: 'bytes',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: appWork,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.blk.work',
        { appWork, totalTime: sum.totalTime },
        ['blk-work'],
      );
    }
    return steps;
  }

  if (mode === 'nonblocking' && options.regularFile && deviceWait > 0) {
    // O_NONBLOCK is ignored on a regular file: the read sleeps on the page-cache miss.
    const sum = comparison.models.nonblocking.summary;
    let t = syscallCost + deviceWait;
    push(
      {
        phase: 'blocked',
        time: t,
        threadState: 'blocked',
        lastReturn: 'none',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: null,
        buffersGathered: 0,
      },
      'step.nb.regular',
      { syscallCost, deviceWait },
      ['nb-flag', 'nb-call'],
    );
    t += copyTime;
    push(
      {
        phase: appWork === 0 ? 'done' : 'copy',
        time: t,
        threadState: appWork === 0 ? 'done' : 'running',
        lastReturn: 'bytes',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: null,
        buffersGathered: 0,
      },
      appWork === 0 ? 'step.nb.regularCopyDone' : 'step.nb.regularCopy',
      { copyTime, totalTime: sum.totalTime },
      ['nb-ok'],
    );
    if (appWork > 0) {
      push(
        {
          phase: 'done',
          time: t + appWork,
          threadState: 'done',
          lastReturn: 'bytes',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: appWork,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.nb.regularFinish',
        { appWork, totalTime: sum.totalTime },
        ['nb-finish'],
      );
    }
    return steps;
  }

  if (mode === 'nonblocking') {
    const sum = comparison.models.nonblocking.summary;
    const readyAt = deviceWait === 0 ? 0 : syscallCost + deviceWait;
    let t = 0;
    let workLeft = appWork;
    let workDone = 0;
    let syscalls = 0;
    let eagain = 0;

    for (;;) {
      const callStart = t;
      t += syscallCost;
      syscalls += 1;
      const isFirst = syscalls === 1;

      if (callStart >= readyAt) {
        t += copyTime;
        const doneAtCopy = workLeft === 0;
        push(
          {
            phase: doneAtCopy ? 'done' : 'copy',
            time: t,
            threadState: doneAtCopy ? 'done' : 'running',
            lastReturn: 'bytes',
            syscallsSoFar: syscalls,
            eagainSoFar: eagain,
            appWorkDone: workDone,
            activeBuffer: null,
            buffersGathered: 0,
          },
          doneAtCopy
            ? eagain === 1
              ? 'step.nb.readyDoneOne'
              : 'step.nb.readyDone'
            : 'step.nb.ready',
          { callNum: syscalls, syscallCost, copyTime, totalTime: sum.totalTime, eagain },
          isFirst ? ['nb-flag', 'nb-call', 'nb-ok'] : ['nb-call', 'nb-ok'],
        );
        break;
      }

      eagain += 1;
      push(
        {
          phase: 'eagain',
          time: t,
          threadState: 'running',
          lastReturn: 'eagain',
          syscallsSoFar: syscalls,
          eagainSoFar: eagain,
          appWorkDone: workDone,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.nb.eagain',
        { callNum: syscalls, syscallCost },
        isFirst ? ['nb-flag', 'nb-call', 'nb-eagain'] : ['nb-call', 'nb-eagain'],
      );

      const workSlice = Math.min(workLeft, pollInterval);
      workLeft -= workSlice;
      workDone += workSlice;
      t += pollInterval;
      push(
        {
          phase: 'work',
          time: t,
          threadState: 'running',
          lastReturn: 'eagain',
          syscallsSoFar: syscalls,
          eagainSoFar: eagain,
          appWorkDone: workDone,
          activeBuffer: null,
          buffersGathered: 0,
        },
        // a slice shorter than the interval works, then waits out the rest (Fix16 L-U18-03)
        workSlice === 0
          ? 'step.nb.idle'
          : workSlice < pollInterval
            ? 'step.nb.workIdle'
            : 'step.nb.work',
        workSlice > 0
          ? { workSlice, pollInterval, workDone, appWork, idle: pollInterval - workSlice }
          : { pollInterval },
        workSlice === 0
          ? ['nb-idle']
          : workSlice < pollInterval
            ? ['nb-work', 'nb-idle']
            : ['nb-work'],
      );
    }

    if (workLeft > 0) {
      t += workLeft;
      push(
        {
          phase: 'done',
          time: t,
          threadState: 'done',
          lastReturn: 'bytes',
          syscallsSoFar: syscalls,
          eagainSoFar: eagain,
          appWorkDone: appWork,
          activeBuffer: null,
          buffersGathered: 0,
        },
        eagain === 1 ? 'step.nb.finishOne' : 'step.nb.finish',
        { remWork: workLeft, totalTime: sum.totalTime, eagain },
        ['nb-finish'],
      );
    }
    return steps;
  }

  if (mode === 'async') {
    const sum = comparison.models.async.summary;
    const ioCompleteTime = sum.ioCompleteTime;
    const workEnd = syscallCost + appWork;
    // Out of work before the I/O completes: aio_suspend() puts the thread to sleep.
    const suspend = (workDone: number) =>
      push(
        {
          phase: 'blocked',
          time: workEnd,
          threadState: 'blocked',
          lastReturn: 'queued',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: workDone,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.aio.suspend',
        { wait: ioCompleteTime - workEnd },
        ['aio-suspend'],
      );

    push(
      {
        phase: 'syscall',
        time: syscallCost,
        threadState: 'running',
        lastReturn: 'queued',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: null,
        buffersGathered: 0,
      },
      'step.aio.submit',
      { syscallCost },
      ['aio-prep', 'aio-submit'],
    );

    if (appWork === 0) {
      suspend(0);
      push(
        {
          phase: 'done',
          time: ioCompleteTime,
          threadState: 'done',
          lastReturn: 'bytes',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: 0,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.aio.reapWait',
        { totalTime: sum.totalTime, wait: ioCompleteTime - workEnd },
        ['aio-kcopy', 'aio-suspend', 'aio-reap'],
      );
    } else if (workEnd < ioCompleteTime) {
      push(
        {
          phase: 'work',
          time: workEnd,
          threadState: 'running',
          lastReturn: 'queued',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: appWork,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.aio.work',
        { appWork },
        ['aio-work'],
      );
      suspend(appWork);
      push(
        {
          phase: 'done',
          time: ioCompleteTime,
          threadState: 'done',
          lastReturn: 'bytes',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: appWork,
          activeBuffer: null,
          buffersGathered: 0,
        },
        'step.aio.reapWait',
        { totalTime: sum.totalTime, wait: ioCompleteTime - workEnd },
        ['aio-kcopy', 'aio-suspend', 'aio-reap'],
      );
    } else {
      const doneAtIo = workEnd === ioCompleteTime;
      push(
        {
          phase: doneAtIo ? 'done' : 'work',
          time: ioCompleteTime,
          threadState: doneAtIo ? 'done' : 'running',
          // aio_return() has not been called yet unless the app reaps it in this same step
          lastReturn: doneAtIo ? 'bytes' : 'queued',
          syscallsSoFar: 1,
          eagainSoFar: 0,
          appWorkDone: ioCompleteTime - syscallCost,
          activeBuffer: null,
          buffersGathered: 0,
        },
        // already-buffered data skips the device wait (Fix16 L-U18-04); the joint finish is the
        // last step and carries the total (L-U18-02)
        doneAtIo
          ? deviceWait > 0
            ? 'step.aio.bgDoneTogether'
            : 'step.aio.bgDoneTogetherBuffered'
          : deviceWait > 0
            ? 'step.aio.bgDone'
            : 'step.aio.bgCopied',
        { totalTime: sum.totalTime },
        doneAtIo ? ['aio-work', 'aio-kcopy', 'aio-suspend', 'aio-reap'] : ['aio-work', 'aio-kcopy'],
      );
      if (!doneAtIo) {
        push(
          {
            phase: 'done',
            time: workEnd,
            threadState: 'done',
            lastReturn: 'bytes',
            syscallsSoFar: 1,
            eagainSoFar: 0,
            appWorkDone: appWork,
            activeBuffer: null,
            buffersGathered: 0,
          },
          'step.aio.reap',
          { totalTime: sum.totalTime },
          ['aio-suspend', 'aio-reap'],
        );
      }
    }
    return steps;
  }

  // Vectored (writev)
  const vsum = comparison.vectored.summary;
  let t = syscallCost;
  push(
    {
      phase: 'syscall',
      time: t,
      threadState: 'running',
      lastReturn: 'queued',
      syscallsSoFar: 1,
      eagainSoFar: 0,
      appWorkDone: 0,
      activeBuffer: null,
      buffersGathered: 0,
    },
    'step.vec.call',
    { buffers, syscallCost },
    ['vec-iov', 'vec-call'],
  );

  for (let i = 0; i < buffers; i++) {
    t += copyTime;
    const isLast = i === buffers - 1;
    push(
      {
        phase: isLast ? 'done' : 'gather',
        time: t,
        threadState: isLast ? 'done' : 'running',
        lastReturn: isLast ? 'bytes' : 'queued',
        syscallsSoFar: 1,
        eagainSoFar: 0,
        appWorkDone: 0,
        activeBuffer: isLast ? null : i,
        buffersGathered: i + 1,
      },
      isLast ? 'step.vec.done' : 'step.vec.gather',
      isLast
        ? {
            idx: i,
            done: i + 1,
            buffers,
            vectoredTime: vsum.vectoredTime,
            separateTime: vsum.separateTime,
          }
        : { idx: i, done: i + 1, buffers, copyTime },
      isLast ? ['vec-gather', 'vec-done'] : ['vec-gather'],
    );
  }

  return steps;
}
