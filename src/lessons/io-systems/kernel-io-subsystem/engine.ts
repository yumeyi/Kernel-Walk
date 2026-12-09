import type { Trace } from '@/engine/trace';
import type { StringKey } from './strings';

export const MODES = ['unbuffered', 'single', 'double', 'spooling', 'errors'] as const;
export type SubsysMode = (typeof MODES)[number];

export const BUF_MODES = ['unbuffered', 'single', 'double'] as const;
export type BufMode = (typeof BUF_MODES)[number];

export const LIMITS = {
  blocks: { min: 2, max: 8 },
  deviceTime: { min: 1, max: 15 },
  copyTime: { min: 1, max: 6 },
  processTime: { min: 1, max: 15 },
  spoolTime: { min: 1, max: 5 },
  printTime: { min: 3, max: 15 },
  maxRetries: { min: 0, max: 3 },
  faultCount: { min: 0, max: 3 },
} as const;

export interface KernelIoInput {
  blocks: number;
  deviceTime: number;
  copyTime: number;
  processTime: number;
  spoolTime: number;
  printTime: number;
  maxRetries: number;
  faultCount: number;
}

export const DEFAULT_INPUT: KernelIoInput = {
  blocks: 5,
  deviceTime: 6,
  copyTime: 2,
  processTime: 5,
  spoolTime: 2,
  printTime: 8,
  maxRetries: 2,
  faultCount: 1,
};

export interface BufSegment {
  kind: 'dev' | 'copy' | 'proc';
  block: number;
  slot: number;
  start: number;
  end: number;
}

export interface BufSummary {
  mode: BufMode;
  totalTime: number;
  deviceBusyTime: number;
  deviceUtilPct: number;
  copyTotalTime: number;
  speedupVsUnbuf: number;
}

export interface BufTimeline {
  mode: BufMode;
  dev: readonly BufSegment[];
  copy: readonly BufSegment[];
  proc: readonly BufSegment[];
  summary: BufSummary;
}

export interface BufferingComparison {
  timelines: Record<BufMode, BufTimeline>;
  maxTime: number;
}

export interface SpoolSegment {
  kind: 'lock' | 'wait' | 'spool' | 'print';
  job: number;
  start: number;
  end: number;
}

export interface SpoolingComparison {
  directProcs: readonly SpoolSegment[];
  directPrinter: readonly SpoolSegment[];
  spoolProcs: readonly SpoolSegment[];
  spoolPrinter: readonly SpoolSegment[];
  maxTime: number;
  directAvgWait: number;
  spoolAvgWait: number;
  directPrinterDone: number;
  spoolPrinterDone: number;
}

/** `fail`: an attempt failed and no retry is left (the request ends in `eio` next). */
export type ReqStatus = 'none' | 'miss' | 'hit' | 'retry' | 'fail' | 'ok' | 'eio';

export interface ErrorCacheComparison {
  requests: 3;
  cacheHits: 1;
  deviceAttempts: number;
  retriesUsed: number;
  eioErrors: 0 | 1;
  finalOutcome: 'ok' | 'eio';
}

export interface SubsystemComparison {
  input: KernelIoInput;
  buffering: BufferingComparison;
  spooling: SpoolingComparison;
  errorCache: ErrorCacheComparison;
}

export type SlotKind = 'empty' | 'filling' | 'ready' | 'copying';

export interface BufferSlotState {
  kind: SlotKind;
  block: number | null;
}

export type StepPhase =
  | 'start'
  | 'dev'
  | 'copy'
  | 'proc'
  | 'enqueue'
  | 'dequeue'
  | 'print'
  | 'lookup'
  | 'read'
  | 'retry'
  | 'insert'
  | 'done';

export interface KernelIoState {
  mode: SubsysMode;
  phase: StepPhase;
  time: number;
  bufA: BufferSlotState;
  bufB: BufferSlotState;
  blocksDone: number;
  spoolQueue: readonly number[];
  printingJob: number | null;
  jobsPrinted: number;
  cacheEntries: readonly number[];
  currentReq: number;
  reqStatuses: readonly ReqStatus[];
  attemptNum: number;
  lastStatus: ReqStatus;
  /** Errors mode: counts up to and including this step (the comparison holds the final ones). */
  ecSoFar: ErrorCacheSoFar;
  comparison: SubsystemComparison;
}

export interface ErrorCacheSoFar {
  /** requests whose lookup has happened */
  requests: number;
  hits: number;
  attempts: number;
  retries: number;
  /** the last request's result once known; `none` while it is still pending */
  outcome: 'none' | 'ok' | 'eio';
}

/**
 * Errors-mode metrics counted up to the given step. Request #1 makes one device attempt, #2 hits
 * the cache, #3 makes `attemptNum` attempts; a retry counts from its own `retry` step on.
 */
export function errorCacheSoFar(
  s: Pick<KernelIoState, 'phase' | 'currentReq' | 'attemptNum' | 'reqStatuses'>,
): ErrorCacheSoFar {
  const started = s.reqStatuses.filter((x) => x !== 'none').length;
  const hits = s.reqStatuses.filter((x) => x === 'hit').length;
  const req1 = s.currentReq === 0 ? s.attemptNum : 1;
  const req3 = s.currentReq === 2 ? s.attemptNum : 0;
  const retries = s.currentReq === 2 ? (s.phase === 'retry' ? req3 : Math.max(0, req3 - 1)) : 0;
  const last = s.reqStatuses[2];
  return {
    requests: started,
    hits,
    attempts: req1 + req3,
    retries,
    outcome: last === 'ok' || last === 'eio' ? last : 'none',
  };
}

const JOB_ARRIVALS = [0, 1, 2] as const;

function clampInt(raw: unknown, fallback: number, min: number, max: number): number {
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function normalize(raw?: Partial<KernelIoInput> | null): KernelIoInput {
  const r = raw ?? {};
  return {
    blocks: clampInt(r.blocks, DEFAULT_INPUT.blocks, LIMITS.blocks.min, LIMITS.blocks.max),
    deviceTime: clampInt(
      r.deviceTime,
      DEFAULT_INPUT.deviceTime,
      LIMITS.deviceTime.min,
      LIMITS.deviceTime.max,
    ),
    copyTime: clampInt(
      r.copyTime,
      DEFAULT_INPUT.copyTime,
      LIMITS.copyTime.min,
      LIMITS.copyTime.max,
    ),
    processTime: clampInt(
      r.processTime,
      DEFAULT_INPUT.processTime,
      LIMITS.processTime.min,
      LIMITS.processTime.max,
    ),
    spoolTime: clampInt(
      r.spoolTime,
      DEFAULT_INPUT.spoolTime,
      LIMITS.spoolTime.min,
      LIMITS.spoolTime.max,
    ),
    printTime: clampInt(
      r.printTime,
      DEFAULT_INPUT.printTime,
      LIMITS.printTime.min,
      LIMITS.printTime.max,
    ),
    maxRetries: clampInt(
      r.maxRetries,
      DEFAULT_INPUT.maxRetries,
      LIMITS.maxRetries.min,
      LIMITS.maxRetries.max,
    ),
    faultCount: clampInt(
      r.faultCount,
      DEFAULT_INPUT.faultCount,
      LIMITS.faultCount.min,
      LIMITS.faultCount.max,
    ),
  };
}

function buildUnbuffered(input: KernelIoInput): BufTimeline {
  const { blocks, deviceTime, processTime } = input;
  const dev: BufSegment[] = [];
  const proc: BufSegment[] = [];
  let t = 0;
  for (let i = 0; i < blocks; i++) {
    dev.push({ kind: 'dev', block: i, slot: 0, start: t, end: t + deviceTime });
    t += deviceTime;
    proc.push({ kind: 'proc', block: i, slot: 0, start: t, end: t + processTime });
    t += processTime;
  }
  const deviceBusyTime = blocks * deviceTime;
  return {
    mode: 'unbuffered',
    dev,
    copy: [],
    proc,
    summary: {
      mode: 'unbuffered',
      totalTime: t,
      deviceBusyTime,
      deviceUtilPct: t > 0 ? Math.round((deviceBusyTime * 100) / t) : 0,
      copyTotalTime: 0,
      speedupVsUnbuf: 1,
    },
  };
}

function buildBuffered(
  input: KernelIoInput,
  mode: 'single' | 'double',
  unbufTotal: number,
): BufTimeline {
  const { blocks, deviceTime, copyTime, processTime } = input;
  const numBuffers = mode === 'single' ? 1 : 2;
  const bufFreeAt = Array<number>(numBuffers).fill(0);
  let devFreeAt = 0;
  let userFreeAt = 0;

  const dev: BufSegment[] = [];
  const copy: BufSegment[] = [];
  const proc: BufSegment[] = [];

  for (let i = 0; i < blocks; i++) {
    const slot = i % numBuffers;
    const devStart = Math.max(devFreeAt, bufFreeAt[slot]!);
    const devEnd = devStart + deviceTime;
    devFreeAt = devEnd;
    dev.push({ kind: 'dev', block: i, slot, start: devStart, end: devEnd });

    const copyStart = Math.max(devEnd, userFreeAt);
    const copyEnd = copyStart + copyTime;
    bufFreeAt[slot] = copyEnd;
    copy.push({ kind: 'copy', block: i, slot, start: copyStart, end: copyEnd });

    const procStart = copyEnd;
    const procEnd = procStart + processTime;
    userFreeAt = procEnd;
    proc.push({ kind: 'proc', block: i, slot, start: procStart, end: procEnd });
  }

  const totalTime = userFreeAt;
  const deviceBusyTime = blocks * deviceTime;
  return {
    mode,
    dev,
    copy,
    proc,
    summary: {
      mode,
      totalTime,
      deviceBusyTime,
      deviceUtilPct: totalTime > 0 ? Math.round((deviceBusyTime * 100) / totalTime) : 0,
      copyTotalTime: blocks * copyTime,
      speedupVsUnbuf: totalTime > 0 ? Math.round((unbufTotal / totalTime) * 100) / 100 : 1,
    },
  };
}

function compareBuffering(input: KernelIoInput): BufferingComparison {
  const unbuffered = buildUnbuffered(input);
  const unbufTotal = unbuffered.summary.totalTime;
  const single = buildBuffered(input, 'single', unbufTotal);
  const double = buildBuffered(input, 'double', unbufTotal);
  const maxTime = Math.max(
    unbuffered.summary.totalTime,
    single.summary.totalTime,
    double.summary.totalTime,
    1,
  );
  return {
    timelines: { unbuffered, single, double },
    maxTime,
  };
}

function round1(x: number): number {
  return Math.round(x * 10) / 10;
}

function compareSpooling(input: KernelIoInput): SpoolingComparison {
  const { spoolTime, printTime } = input;
  const directProcs: SpoolSegment[] = [];
  const directPrinter: SpoolSegment[] = [];
  const spoolProcs: SpoolSegment[] = [];
  const spoolPrinter: SpoolSegment[] = [];

  let directFree = 0;
  let directWaitSum = 0;
  for (let j = 0; j < JOB_ARRIVALS.length; j++) {
    const arr = JOB_ARRIVALS[j]!;
    const start = Math.max(arr, directFree);
    const end = start + printTime;
    directFree = end;
    directWaitSum += end - arr;
    directProcs.push({ kind: 'lock', job: j + 1, start: arr, end });
    directPrinter.push({ kind: 'print', job: j + 1, start, end });
  }

  let spoolDiskFree = 0;
  let spoolPrintFree = 0;
  let spoolWaitSum = 0;
  for (let j = 0; j < JOB_ARRIVALS.length; j++) {
    const arr = JOB_ARRIVALS[j]!;
    const spStart = Math.max(arr, spoolDiskFree);
    const spEnd = spStart + spoolTime;
    spoolDiskFree = spEnd;
    spoolWaitSum += spEnd - arr;
    // the bar shows only the actual write; any time queued behind earlier jobs is a separate wait
    if (spStart > arr) spoolProcs.push({ kind: 'wait', job: j + 1, start: arr, end: spStart });
    spoolProcs.push({ kind: 'spool', job: j + 1, start: spStart, end: spEnd });

    const prStart = Math.max(spEnd, spoolPrintFree);
    const prEnd = prStart + printTime;
    spoolPrintFree = prEnd;
    spoolPrinter.push({ kind: 'print', job: j + 1, start: prStart, end: prEnd });
  }

  return {
    directProcs,
    directPrinter,
    spoolProcs,
    spoolPrinter,
    maxTime: Math.max(directFree, spoolPrintFree, 1),
    directAvgWait: round1(directWaitSum / JOB_ARRIVALS.length),
    spoolAvgWait: round1(spoolWaitSum / JOB_ARRIVALS.length),
    directPrinterDone: directFree,
    spoolPrinterDone: spoolPrintFree,
  };
}

function buildErrorCache(input: KernelIoInput): ErrorCacheComparison {
  const { maxRetries, faultCount } = input;
  const req2Attempts = Math.min(faultCount + 1, 1 + maxRetries);
  const retriesUsed = Math.max(0, req2Attempts - 1);
  const failed = faultCount > maxRetries;
  return {
    requests: 3,
    cacheHits: 1,
    deviceAttempts: 1 + req2Attempts,
    retriesUsed,
    eioErrors: failed ? 1 : 0,
    finalOutcome: failed ? 'eio' : 'ok',
  };
}

export function compareAll(raw?: Partial<KernelIoInput> | null): SubsystemComparison {
  const input = normalize(raw);
  return {
    input,
    buffering: compareBuffering(input),
    spooling: compareSpooling(input),
    errorCache: buildErrorCache(input),
  };
}

/** Which buffering events the narration has reported so far (one flag per block and kind). */
interface Narrated {
  dev: boolean[];
  copy: boolean[];
  proc: boolean[];
}

/**
 * The state of one kernel buffer slot after the events narrated so far (Fix16 M-U19-01). Reading
 * the timeline by time alone showed, at an instant shared by several events, what the later ones
 * do (COPY B1 before "device finishes B1", then READY again). Here a boundary happens only once
 * the event that causes it has been narrated:
 * - block i starts filling once the device is free (dev i−1 read) and its slot is free (the copy
 *   of the block before it in that slot);
 * - it is ready once its read is narrated, and is being copied once the app has also finished the
 *   block before it (proc i−1); the copy ends with its own event.
 * The block a device event just finished reads READY in that step, as the narration says.
 */
function slotStateOf(
  tl: BufTimeline,
  numBuffers: number,
  slot: number,
  seen: Narrated,
  justReady: { slot: number; block: number } | null,
): BufferSlotState {
  if (justReady && justReady.slot === slot) return { kind: 'ready', block: justReady.block };
  const was = (flags: boolean[], i: number) => i < 0 || flags[i] === true;
  let state: BufferSlotState = { kind: 'empty', block: null };
  for (let i = 0; i < tl.dev.length; i++) {
    if (tl.dev[i]!.slot !== slot) continue;
    const started = was(seen.dev, i - 1) && was(seen.copy, i - numBuffers);
    if (!started || was(seen.copy, i)) continue;
    if (!was(seen.dev, i)) state = { kind: 'filling', block: i };
    else if (!was(seen.proc, i - 1)) state = { kind: 'ready', block: i };
    else state = { kind: 'copying', block: i };
  }
  return state;
}

export function simulate(
  rawInput?: Partial<KernelIoInput> | null,
  rawMode: SubsysMode = 'double',
): Trace<KernelIoState, StringKey, string> {
  const mode: SubsysMode = (MODES as readonly string[]).includes(rawMode) ? rawMode : 'double';
  const comparison = compareAll(rawInput);
  const {
    blocks,
    deviceTime,
    copyTime,
    processTime,
    spoolTime,
    printTime,
    maxRetries,
    faultCount,
  } = comparison.input;

  const steps: {
    state: KernelIoState;
    narration: { key: StringKey; params: Record<string, string | number> };
    marks: readonly string[];
  }[] = [];

  const push = (
    patch: Omit<KernelIoState, 'mode' | 'comparison' | 'ecSoFar'>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: readonly string[],
  ) => {
    steps.push({
      state: { mode, ...patch, ecSoFar: errorCacheSoFar(patch), comparison },
      narration: { key, params },
      marks,
    });
  };

  const baseIdle: Omit<KernelIoState, 'mode' | 'comparison' | 'ecSoFar'> = {
    phase: 'start',
    time: 0,
    bufA: { kind: 'empty', block: null },
    bufB: { kind: 'empty', block: null },
    blocksDone: 0,
    spoolQueue: [],
    printingJob: null,
    jobsPrinted: 0,
    cacheEntries: [],
    currentReq: 0,
    reqStatuses: ['none', 'none', 'none'],
    attemptNum: 0,
    lastStatus: 'none',
  };

  push(baseIdle, 'step.start', { mode }, []);

  if (mode === 'unbuffered') {
    const tl = comparison.buffering.timelines.unbuffered;
    for (let i = 0; i < blocks; i++) {
      const d = tl.dev[i]!;
      const p = tl.proc[i]!;
      push(
        {
          ...baseIdle,
          phase: 'dev',
          time: d.end,
          blocksDone: i,
        },
        'step.unbuf.read',
        { b: i, deviceTime },
        ['unbuf-read'],
      );
      push(
        {
          ...baseIdle,
          phase: i === blocks - 1 ? 'done' : 'proc',
          time: p.end,
          blocksDone: i + 1,
        },
        'step.unbuf.proc',
        { b: i, processTime, done: i + 1, total: blocks },
        ['unbuf-proc'],
      );
    }
    return steps;
  }

  if (mode === 'single' || mode === 'double') {
    const tl = comparison.buffering.timelines[mode];
    type Ev = { time: number; kind: 'dev' | 'copy' | 'proc'; block: number; slot: number };
    const events: Ev[] = [];
    for (let i = 0; i < blocks; i++) {
      const d = tl.dev[i]!;
      const c = tl.copy[i]!;
      const p = tl.proc[i]!;
      events.push({ time: d.end, kind: 'dev', block: i, slot: d.slot });
      events.push({ time: c.end, kind: 'copy', block: i, slot: c.slot });
      events.push({ time: p.end, kind: 'proc', block: i, slot: p.slot });
    }
    // At one instant, report the app finishing its block first: the timeline already shows that
    // bar ending, and the counter must agree with it.
    const order = { proc: 0, dev: 1, copy: 2 } as const;
    events.sort((a, b) => a.time - b.time || order[a.kind] - order[b.kind] || a.block - b.block);

    let done = 0;
    const numBuffers = mode === 'single' ? 1 : 2;
    const seen: Narrated = { dev: [], copy: [], proc: [] };
    for (let k = 0; k < events.length; k++) {
      const ev = events[k]!;
      if (ev.kind === 'proc') done += 1;
      seen[ev.kind][ev.block] = true;
      const isLast = k === events.length - 1;
      const slotName = ev.slot === 0 ? 'Buf A' : 'Buf B';
      const justReady = ev.kind === 'dev' ? { slot: ev.slot, block: ev.block } : null;
      const bufA = slotStateOf(tl, numBuffers, 0, seen, justReady);
      const bufB =
        mode === 'double'
          ? slotStateOf(tl, numBuffers, 1, seen, justReady)
          : { kind: 'empty' as const, block: null };

      const marks =
        mode === 'single'
          ? ev.kind === 'dev'
            ? ev.block === 0
              ? ['sbuf-read']
              : ['sbuf-next']
            : ev.kind === 'copy'
              ? ['sbuf-copy']
              : ['sbuf-proc']
          : ev.kind === 'dev'
            ? // like the single buffer: the call that started this block's read, then the wait for it
              ev.block > 0
              ? ['dbuf-next', 'dbuf-wait', 'dbuf-swap']
              : ['dbuf-prime', 'dbuf-wait', 'dbuf-swap']
            : ev.kind === 'copy'
              ? ['dbuf-copy']
              : ['dbuf-proc'];

      push(
        {
          ...baseIdle,
          phase: isLast ? 'done' : ev.kind,
          time: ev.time,
          bufA,
          bufB,
          blocksDone: done,
        },
        ev.kind === 'dev'
          ? 'step.buf.read'
          : ev.kind === 'copy'
            ? 'step.buf.copy'
            : done === blocks
              ? 'step.buf.procLast'
              : 'step.buf.proc',
        ev.kind === 'dev'
          ? { b: ev.block, slot: slotName, deviceTime }
          : ev.kind === 'copy'
            ? { b: ev.block, slot: slotName, copyTime }
            : { b: ev.block, processTime, done, total: blocks },
        marks,
      );
    }
    return steps;
  }

  if (mode === 'spooling') {
    const sp = comparison.spooling;
    type SpEv = { time: number; kind: 'enqueue' | 'dequeue' | 'print'; job: number };
    const events: SpEv[] = [];
    const writes = sp.spoolProcs.filter((x) => x.kind === 'spool');
    for (let j = 0; j < writes.length; j++) {
      const s = writes[j]!;
      const p = sp.spoolPrinter[j]!;
      events.push({ time: s.end, kind: 'enqueue', job: s.job });
      events.push({ time: p.start, kind: 'dequeue', job: p.job });
      events.push({ time: p.end, kind: 'print', job: p.job });
    }
    const order = { enqueue: 0, print: 1, dequeue: 2 } as const;
    events.sort((a, b) => a.time - b.time || order[a.kind] - order[b.kind] || a.job - b.job);

    let queue: number[] = [];
    let printing: number | null = null;
    let printed = 0;

    for (let k = 0; k < events.length; k++) {
      const ev = events[k]!;
      if (ev.kind === 'enqueue') {
        queue = [...queue, ev.job];
      } else if (ev.kind === 'dequeue') {
        queue = queue.filter((x) => x !== ev.job);
        printing = ev.job;
      } else {
        printing = null;
        printed += 1;
      }
      const isLast = k === events.length - 1;
      push(
        {
          ...baseIdle,
          phase: isLast ? 'done' : ev.kind,
          time: ev.time,
          spoolQueue: queue,
          printingJob: printing,
          jobsPrinted: printed,
        },
        ev.kind === 'enqueue'
          ? 'step.sp.enqueue'
          : ev.kind === 'dequeue'
            ? 'step.sp.dequeue'
            : 'step.sp.print',
        ev.kind === 'enqueue'
          ? { j: ev.job, spoolTime }
          : ev.kind === 'dequeue'
            ? { j: ev.job }
            : { j: ev.job, printTime, done: printed },
        ev.kind === 'enqueue'
          ? ['sp-write', 'sp-enqueue', 'sp-return']
          : ev.kind === 'dequeue'
            ? ['sp-dequeue', 'sp-send']
            : ['sp-print'],
      );
    }
    return steps;
  }

  // Cache & error recovery
  let t = 0;
  let cache: number[] = [];
  const statuses: ReqStatus[] = ['none', 'none', 'none'];
  const setStatus = (idx: number, st: ReqStatus): ReqStatus[] => {
    const next = [...statuses];
    next[idx] = st;
    statuses[idx] = st;
    return next;
  };

  // Request 0: read(blk 10) -> miss -> clean read -> insert cache
  t += 1;
  push(
    {
      ...baseIdle,
      phase: 'lookup',
      time: t,
      cacheEntries: cache,
      currentReq: 0,
      reqStatuses: setStatus(0, 'miss'),
      lastStatus: 'miss',
    },
    'step.ec.lookupMiss',
    { n: 1, blk: 10 },
    ['ec-lookup'],
  );

  t += deviceTime;
  push(
    {
      ...baseIdle,
      phase: 'read',
      time: t,
      cacheEntries: cache,
      currentReq: 0,
      reqStatuses: [...statuses],
      attemptNum: 1,
      lastStatus: 'ok',
    },
    'step.ec.readOk',
    { a: 1, max: 1 + maxRetries, blk: 10 },
    ['ec-read'],
  );

  t += 1;
  cache = [10];
  push(
    {
      ...baseIdle,
      phase: 'insert',
      time: t,
      cacheEntries: cache,
      currentReq: 0,
      reqStatuses: setStatus(0, 'ok'),
      attemptNum: 1,
      lastStatus: 'ok',
    },
    'step.ec.insert',
    { blk: 10 },
    ['ec-insert'],
  );

  // Request 1: read(blk 10) -> cache hit!
  t += 1;
  push(
    {
      ...baseIdle,
      phase: 'lookup',
      time: t,
      cacheEntries: cache,
      currentReq: 1,
      reqStatuses: setStatus(1, 'hit'),
      attemptNum: 0,
      lastStatus: 'hit',
    },
    'step.ec.lookupHit',
    { n: 2, blk: 10 },
    ['ec-lookup', 'ec-hit'],
  );

  // Request 2: read(blk 24) -> miss -> faultCount transient faults up to 1 + maxRetries attempts
  t += 1;
  push(
    {
      ...baseIdle,
      phase: 'lookup',
      time: t,
      cacheEntries: cache,
      currentReq: 2,
      reqStatuses: setStatus(2, 'miss'),
      attemptNum: 0,
      lastStatus: 'miss',
    },
    'step.ec.lookupMiss',
    { n: 3, blk: 24 },
    ['ec-lookup'],
  );

  const totalAllowed = 1 + maxRetries;
  const attempts = Math.min(faultCount + 1, totalAllowed);
  for (let a = 1; a <= attempts; a++) {
    const failed = a <= faultCount;
    t += deviceTime;
    push(
      {
        ...baseIdle,
        phase: 'read',
        time: t,
        cacheEntries: cache,
        currentReq: 2,
        reqStatuses: [...statuses],
        attemptNum: a,
        lastStatus: !failed ? 'ok' : a <= maxRetries ? 'retry' : 'fail',
      },
      !failed ? 'step.ec.readOk' : a <= maxRetries ? 'step.ec.readFail' : 'step.ec.readFailLast',
      { a, max: totalAllowed, blk: 24 },
      ['ec-read'],
    );

    if (failed) {
      if (a <= maxRetries) {
        push(
          {
            ...baseIdle,
            phase: 'retry',
            time: t,
            cacheEntries: cache,
            currentReq: 2,
            reqStatuses: setStatus(2, 'retry'),
            attemptNum: a,
            lastStatus: 'retry',
          },
          'step.ec.retry',
          { a, max: totalAllowed },
          ['ec-retry'],
        );
      } else {
        push(
          {
            ...baseIdle,
            phase: 'done',
            time: t,
            cacheEntries: cache,
            currentReq: 2,
            reqStatuses: setStatus(2, 'eio'),
            attemptNum: a,
            lastStatus: 'eio',
          },
          'step.ec.eio',
          { n: totalAllowed },
          ['ec-log', 'ec-eio'],
        );
      }
    } else {
      t += 1;
      cache = [10, 24];
      push(
        {
          ...baseIdle,
          phase: 'done',
          time: t,
          cacheEntries: cache,
          currentReq: 2,
          reqStatuses: setStatus(2, 'ok'),
          attemptNum: a,
          lastStatus: 'ok',
        },
        'step.ec.insert',
        { blk: 24 },
        ['ec-insert'],
      );
    }
  }

  return steps;
}
