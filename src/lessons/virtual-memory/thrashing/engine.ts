import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/* ------------------------------------------------------------------------------------------
 * 1. Utilization curve — an *illustrative* model, not a measurement.
 *    n processes each want `wss` frames and `memory` frames exist. Without thrashing each process
 *    is blocked (I/O) a fraction `blocked0` of the time, so utilization is 1 − blocked0^n. Once
 *    n·wss > memory the processes lack frames, page-fault I/O dominates and the blocked fraction
 *    climbs toward 1 (reaching 1 when the demand is twice the memory).
 * ---------------------------------------------------------------------------------------- */

export interface CurveInput {
  /** Physical frames available to user processes. */
  memory: number;
  /** Working-set size of each process in frames. */
  wss: number;
  /** Percent of time a process waits for I/O when it has all the memory it needs (0–90). */
  blockedPct: number;
}

export const CURVE_LIMITS = {
  memory: [20, 1000],
  wss: [2, 200],
  blockedPct: [10, 90],
} as const;

const clampN = (v: number, lo: number, hi: number, dflt = lo) =>
  Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : dflt));

export function normalizeCurve(i: CurveInput): CurveInput {
  return {
    memory: Math.round(clampN(i.memory, ...CURVE_LIMITS.memory)),
    wss: Math.round(clampN(i.wss, ...CURVE_LIMITS.wss)),
    blockedPct: Math.round(clampN(i.blockedPct, ...CURVE_LIMITS.blockedPct)),
  };
}

export function utilization(n: number, raw: CurveInput): number {
  const { memory, wss, blockedPct } = normalizeCurve(raw);
  if (n <= 0) return 0;
  const b0 = blockedPct / 100;
  const r = memory / (n * wss);
  const s = r >= 1 ? 0 : Math.min(1, (1 - r) / 0.5);
  const blocked = b0 + (1 - b0) * s;
  return 1 - Math.pow(blocked, n);
}

export interface CurvePoint {
  n: number;
  util: number;
  /** Demand exceeds memory. */
  thrashing: boolean;
}

export function curvePoints(raw: CurveInput): {
  points: CurvePoint[];
  peak: CurvePoint;
  /** Processes whose working sets all fit in memory: floor(memory / wss). */
  fit: number;
} {
  const input = normalizeCurve(raw);
  const maxN = Math.min(60, Math.max(4, Math.ceil((2.6 * input.memory) / input.wss)));
  const points = Array.from({ length: maxN }, (_, k) => ({
    n: k + 1,
    util: utilization(k + 1, input),
    thrashing: (k + 1) * input.wss > input.memory,
  }));
  // The first point that reaches the maximum as displayed (0.1 %): with little I/O the curve sits at
  // 100 % for a while, and floating-point noise must not move the peak along that plateau.
  const shown = (u: number) => Math.round(u * 1000);
  const best = Math.max(...points.map((p) => shown(p.util)));
  const peak = points.find((p) => shown(p.util) === best)!;
  return { points, peak, fit: Math.floor(input.memory / input.wss) };
}

/**
 * Which explanation the curve gets: nothing fits (`none`), everything on the chart fits (`allFit`),
 * the peak lies past the last count that fits (`past`), or at / before it (`fit`).
 */
export function curveCase(c: ReturnType<typeof curvePoints>): 'none' | 'allFit' | 'past' | 'fit' {
  if (c.fit === 0) return 'none';
  if (c.fit >= c.points.length) return 'allFit';
  return c.peak.n > c.fit ? 'past' : 'fit';
}

/* ------------------------------------------------------------------------------------------
 * 2. Working-set model: window of the last Δ references per process, WSS = distinct pages,
 *    D = Σ WSS. D > m (frames) means thrashing is coming.
 * ---------------------------------------------------------------------------------------- */

export const WS_LIMITS = {
  minDelta: 1,
  maxDelta: 20,
  maxFrames: 100,
  maxLen: 60,
  procs: 3,
} as const;

export interface WsInput {
  delta: number;
  frames: number;
  /** Reference strings of the processes (up to three). */
  procs: number[][];
}

export interface ProcSnapshot {
  /** Page referenced at this time (null once the process has finished). */
  page: number | null;
  /** Pages in the window, sorted. */
  workingSet: number[];
  wss: number;
}

export interface WsState {
  /** 1-based time; 0 before the first reference. */
  time: number;
  procs: readonly ProcSnapshot[];
  demand: number;
  overload: boolean;
  /** Per-process WSS and total demand up to this time (for the chart). */
  history: { wss: readonly (readonly number[])[]; demand: readonly number[] };
}

export function normalizeWs(i: WsInput): WsInput {
  return {
    delta: Math.round(clampN(i.delta, WS_LIMITS.minDelta, WS_LIMITS.maxDelta, 4)),
    frames: Math.round(clampN(i.frames, 1, WS_LIMITS.maxFrames, 8)),
    procs: i.procs
      .slice(0, WS_LIMITS.procs)
      .map((p) =>
        p.slice(0, WS_LIMITS.maxLen).map((x) => Math.max(0, Math.min(999, Math.round(x || 0)))),
      ),
  };
}

export function simulateWs(raw: WsInput): Trace<WsState, StringKey> {
  const input = normalizeWs(raw);
  const { delta, frames, procs } = input;
  const len = procs.reduce((a, p) => Math.max(a, p.length), 0);
  const wssHist: number[][] = procs.map(() => []);
  const demandHist: number[] = [];
  const empty: WsState = {
    time: 0,
    procs: procs.map(() => ({ page: null, workingSet: [], wss: 0 })),
    demand: 0,
    overload: false,
    history: { wss: wssHist.map(() => []), demand: [] },
  };
  const steps: Step<WsState, StringKey>[] = [
    {
      state: empty,
      narration: { key: len === 0 ? 'ws.empty' : 'ws.start', params: { delta, frames } },
      marks: [],
    },
  ];
  for (let t = 1; t <= len; t++) {
    const snaps: ProcSnapshot[] = procs.map((p, i) => {
      const lo = Math.max(0, t - delta);
      const window = p.slice(lo, Math.min(t, p.length));
      const set = [...new Set(window)].sort((a, b) => a - b);
      wssHist[i]!.push(set.length);
      return { page: t <= p.length ? p[t - 1]! : null, workingSet: set, wss: set.length };
    });
    const demand = snaps.reduce((a, s) => a + s.wss, 0);
    demandHist.push(demand);
    const overload = demand > frames;
    steps.push({
      state: {
        time: t,
        procs: snaps,
        demand,
        overload,
        history: { wss: wssHist.map((h) => [...h]), demand: [...demandHist] },
      },
      narration: {
        key: overload ? 'ws.overload' : 'ws.ok',
        params: { t, demand, frames, delta },
      },
      marks: overload ? ['ws', 'suspend'] : ['ws'],
    });
  }
  return steps;
}

/* ------------------------------------------------------------------------------------------
 * 3. Page-fault-frequency (PFF) control of one process's frame allocation. After each reference
 *    the fault rate over the last PFF_WINDOW references is compared with two bounds: above the
 *    upper bound the process gets one more frame, below the lower bound it loses one — but only an
 *    idle frame (free, or holding a page not used during the last window), so a process that fits
 *    its locality exactly does not oscillate. After a change the window starts again.
 *    Replacement inside the allocation is LRU.
 * ---------------------------------------------------------------------------------------- */

export const PFF_WINDOW = 5;
export const PFF_LIMITS = { maxFrames: 10, maxLen: 80, initialFrames: [1, 10] } as const;

export interface PffInput {
  refs: number[];
  /** Percent bounds, lower < upper. */
  lowerPct: number;
  upperPct: number;
  initialFrames: number;
}

export interface PffState {
  index: number;
  page: number | null;
  fault: boolean;
  frames: number;
  /** Resident pages, least recently used first. */
  resident: number[];
  faults: number;
  /** Fault rate (0–1) over the last window, null while warming up. */
  rate: number | null;
  action: 'none' | 'grow' | 'shrink' | 'keep';
  /** Frames allocated after each reference so far, and the fault flags (for the chart). */
  framesHistory: number[];
  faultHistory: boolean[];
}

export function normalizePff(i: PffInput): PffInput {
  const lower = Math.round(clampN(i.lowerPct, 0, 95, 20));
  const upper = Math.round(clampN(i.upperPct, lower + 5, 100, 60));
  return {
    refs: i.refs
      .slice(0, PFF_LIMITS.maxLen)
      .map((x) => Math.max(0, Math.min(999, Math.round(x || 0)))),
    lowerPct: lower,
    upperPct: upper,
    initialFrames: Math.round(clampN(i.initialFrames, ...PFF_LIMITS.initialFrames, 3)),
  };
}

export function simulatePff(raw: PffInput): Trace<PffState, StringKey> {
  const input = normalizePff(raw);
  let frames = input.initialFrames;
  let resident: number[] = [];
  let faults = 0;
  let recent: boolean[] = [];
  const lastUse = new Map<number, number>();
  const framesHistory: number[] = [];
  const faultHistory: boolean[] = [];
  const steps: Step<PffState, StringKey>[] = [
    {
      state: {
        index: -1,
        page: null,
        fault: false,
        frames,
        resident: [],
        faults: 0,
        rate: null,
        action: 'none',
        framesHistory: [],
        faultHistory: [],
      },
      narration: {
        key: input.refs.length === 0 ? 'pff.empty' : 'pff.start',
        params: { n: frames, lower: input.lowerPct, upper: input.upperPct },
      },
      marks: [],
    },
  ];
  input.refs.forEach((page, index) => {
    const fault = !resident.includes(page);
    if (fault) faults++;
    // The rate includes this reference. Textbook order: when it is too high, the process gets a new
    // frame first, so a fault loads into it instead of replacing a page.
    recent.push(fault);
    if (recent.length > PFF_WINDOW) recent.shift();
    const rate = recent.length >= PFF_WINDOW ? recent.filter(Boolean).length / PFF_WINDOW : null;
    let action: PffState['action'] = rate === null ? 'none' : 'keep';
    // were there free frames before this reference? (start-up faults, Fix16 L-U15-02)
    const spare = resident.length < frames;
    if (rate !== null && rate * 100 > input.upperPct && frames < PFF_LIMITS.maxFrames) {
      frames++;
      action = 'grow';
    }
    let evicted: number | null = null;
    if (fault) {
      if (resident.length >= frames) evicted = resident.shift()!;
      resident = [...resident, page];
    } else {
      resident = [...resident.filter((p) => p !== page), page];
    }
    lastUse.set(page, index);
    // Too low: take back a frame, but only an idle one (free, or holding a page unused in the window).
    let released: number | null = null;
    let freeTaken = false;
    if (
      action === 'keep' &&
      rate! * 100 < input.lowerPct &&
      frames > 1 &&
      (resident.length < frames || index - (lastUse.get(resident[0]!) ?? -1) >= PFF_WINDOW)
    ) {
      freeTaken = resident.length < frames;
      frames--;
      action = 'shrink';
      if (resident.length > frames) released = resident.shift()!;
    }
    if (action === 'grow' || action === 'shrink') recent = [];
    framesHistory.push(frames);
    faultHistory.push(fault);
    steps.push({
      state: {
        index,
        page,
        fault,
        frames,
        resident: [...resident],
        faults,
        rate,
        action,
        framesHistory: [...framesHistory],
        faultHistory: [...faultHistory],
      },
      narration: {
        key:
          action === 'grow'
            ? fault
              ? spare
                ? 'pff.growFaultSpare'
                : 'pff.growFault'
              : 'pff.growHit'
            : action === 'shrink'
              ? fault
                ? evicted !== null
                  ? 'pff.shrinkFaultEvict'
                  : freeTaken
                    ? 'pff.shrinkFaultFree'
                    : 'pff.shrinkFault'
                : freeTaken
                  ? 'pff.shrinkHitFree'
                  : 'pff.shrinkHit'
              : fault
                ? evicted === null
                  ? 'pff.fault'
                  : 'pff.faultEvict'
                : 'pff.hit',
        params: {
          page,
          frames,
          rate: rate === null ? 0 : Math.round(rate * 100),
          lower: input.lowerPct,
          upper: input.upperPct,
          evicted: evicted ?? 0,
          released: released ?? 0,
        },
      },
      // while the window is not full yet, no rate is computed: only the warm-up check runs
      marks:
        rate === null
          ? ['warmup', ...(fault ? ['load'] : [])]
          : [
              'pff',
              ...(action === 'grow' ? ['grow'] : action === 'shrink' ? ['shrink'] : []),
              ...(fault ? ['load'] : []),
            ],
    });
  });
  return steps;
}

export interface PffMetrics {
  faults: number;
  refs: number;
  /** Average number of frames used. */
  meanFrames: number;
  maxFrames: number;
}

export function pffMetrics(trace: Trace<PffState, StringKey>): PffMetrics {
  const last = trace[trace.length - 1]!.state;
  const h = last.framesHistory;
  return {
    faults: last.faults,
    refs: h.length,
    meanFrames: h.length === 0 ? 0 : h.reduce((a, b) => a + b, 0) / h.length,
    maxFrames: h.reduce((a, b) => Math.max(a, b), 0),
  };
}

/** Helper for presets: repeat a loop of pages `times` times. */
export function loop(pages: number[], times: number): number[] {
  return Array.from({ length: times }, () => pages).flat();
}
