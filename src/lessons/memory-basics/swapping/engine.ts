import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Swapping with a backing store. A script of `run X` operations says which process gets the CPU next.
 *  - process mode: the whole process (its full size) must be resident to run, as in classic swapping.
 *  - page mode: only the pages in use (a working set, WS_PERCENT of the size) have to be resident,
 *    which is what paged systems do in practice (swapping pages, not processes).
 * Whatever does not fit is evicted least-recently-used first (a process that has run is dirty, so
 * evicting it writes it out). Transfer time = MB / rate; every run gets one QUANTUM_S of CPU.
 */

export const MAX_PROCS = 6;
export const MAX_OPS = 24;
export const QUANTUM_S = 2;
export const WS_PERCENT = 25;
/** MB a process needs in memory: all of it, or its working set rounded up to a whole MB (≥ 1). */
export const residentMB = (size: number, mode: Mode): number =>
  mode === 'page' ? Math.max(1, Math.ceil((size * WS_PERCENT) / 100)) : size;
export const LIMITS = {
  ram: [20, 1000],
  size: [1, 1000],
  rate: [10, 2000],
} as const;
export const NAMES = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export type Mode = 'process' | 'page';
export const MODES: Mode[] = ['process', 'page'];

export interface SwapInput {
  ram: number;
  /** Rate to the backing store in MB/s. */
  rate: number;
  /** Process sizes in MB, for A, B, C … */
  sizes: number[];
  ops: string[];
  mode: Mode;
}

export type Stage = 'idle' | 'request' | 'resident' | 'evict' | 'load' | 'run' | 'fail' | 'ignored';

export interface Resident {
  name: string;
  /** MB that must be resident (size, or the working set in page mode). */
  mb: number;
}

export interface SwapState {
  index: number;
  stage: Stage;
  mode: Mode;
  ram: number;
  /** Resident processes, least recently used first. */
  resident: Resident[];
  /** Processes that have an image on the backing store. */
  swapped: string[];
  /** Process being served. */
  focus: string | null;
  /**
   * `load` is the one-time read of a program that has never run; any system pays it. Only `swap`
   * (evictions and swap-ins) is the cost of swapping, so `transfers`/`movedMb` count those alone.
   */
  time: { load: number; swap: number; cpu: number };
  transfers: number;
  movedMb: number;
}

const clampInt = (v: number, [lo, hi]: readonly [number, number]) =>
  Math.min(hi, Math.max(lo, Number.isNaN(v) ? lo : Math.round(v)));

export function normalize(input: SwapInput): SwapInput {
  const sizes = (input?.sizes ?? []).slice(0, MAX_PROCS).map((s) => clampInt(s, LIMITS.size));
  return {
    ram: clampInt(input?.ram ?? LIMITS.ram[0], LIMITS.ram),
    rate: clampInt(input?.rate ?? LIMITS.rate[0], LIMITS.rate),
    sizes: sizes.length ? sizes : [LIMITS.size[0]],
    mode: input?.mode === 'page' ? 'page' : 'process',
    ops: (input?.ops ?? [])
      .map((o) => String(o).trim().toUpperCase())
      .filter((o) => (NAMES as readonly string[]).includes(o))
      .slice(0, MAX_OPS),
  };
}

/** "run A, B, C" or "A B C": process names in order. */
export function parseOps(text: string): string[] {
  return text
    .split(/[,;\s]+/)
    .map((g) => g.replace(/^run$/i, '').trim().toUpperCase())
    .filter((g) => g.length === 1 && (NAMES as readonly string[]).includes(g));
}

export function formatOps(ops: string[]): string {
  // i18n-ok: written back into the input box, which parses commas
  return ops.join(', ');
}

/** Seconds as shown: to the millisecond. Times are summed unrounded and rounded only for display. */
export const roundS = (s: number) => Math.round(s * 1000) / 1000;
const secs = (mb: number, rate: number) => mb / rate;

export function simulate(raw: SwapInput): Trace<SwapState, StringKey> {
  const inp = normalize(raw);
  const mbOf = (name: string): number => {
    const size = inp.sizes[NAMES.indexOf(name as (typeof NAMES)[number])];
    if (size === undefined) return 0;
    return residentMB(size, inp.mode);
  };
  let s: SwapState = {
    index: -1,
    stage: 'idle',
    mode: inp.mode,
    ram: inp.ram,
    resident: [],
    swapped: [],
    focus: null,
    time: { load: 0, swap: 0, cpu: 0 },
    transfers: 0,
    movedMb: 0,
  };
  const steps: Step<SwapState, StringKey>[] = [];
  const push = (
    patch: Partial<SwapState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    Object.freeze(s.resident);
    Object.freeze(s.swapped);
    Object.freeze(s.time);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const used = () => s.resident.reduce((t, r) => t + r.mb, 0);

  push(
    {},
    inp.mode === 'process' ? 'step.startProcess' : 'step.startPage',
    {
      ram: inp.ram,
      ws: WS_PERCENT,
    },
    [],
  );

  inp.ops.forEach((name, index) => {
    const mb = mbOf(name);
    if (mb === 0) {
      // an unknown name is ignored: nothing runs and nothing is highlighted
      push({ index, stage: 'ignored', focus: null }, 'step.noProcess', { p: name }, []);
      return;
    }
    push({ index, stage: 'request', focus: name }, 'step.request', { p: name, mb }, ['request']);
    if (mb > inp.ram) {
      push(
        { stage: 'fail', focus: null },
        inp.mode === 'page' ? 'step.tooBigPage' : 'step.tooBig',
        { p: name, mb, ram: inp.ram },
        ['fail'],
      );
      return;
    }
    const at = s.resident.findIndex((r) => r.name === name);
    if (at >= 0) {
      push(
        {
          stage: 'resident',
          resident: [...s.resident.slice(0, at), ...s.resident.slice(at + 1), s.resident[at]!],
        },
        'step.hit',
        { p: name },
        ['hit'],
      );
    } else {
      while (used() + mb > inp.ram) {
        const victim = s.resident[0]!;
        const t = secs(victim.mb, inp.rate);
        push(
          {
            stage: 'evict',
            resident: s.resident.slice(1),
            swapped: s.swapped.includes(victim.name) ? s.swapped : [...s.swapped, victim.name],
            time: { ...s.time, swap: s.time.swap + t },
            transfers: s.transfers + 1,
            movedMb: s.movedMb + victim.mb,
          },
          inp.mode === 'page' ? 'step.evictPage' : 'step.evict',
          { v: victim.name, mb: victim.mb, t: roundS(t) },
          ['evict'],
        );
      }
      const t = secs(mb, inp.rate);
      const fromStore = s.swapped.includes(name);
      const add = (v: number) => v + t;
      push(
        {
          stage: 'load',
          resident: [...s.resident, { name, mb }],
          swapped: s.swapped.filter((n) => n !== name),
          time: fromStore
            ? { ...s.time, swap: add(s.time.swap) }
            : { ...s.time, load: add(s.time.load) },
          transfers: s.transfers + (fromStore ? 1 : 0),
          movedMb: s.movedMb + (fromStore ? mb : 0),
        },
        fromStore ? 'step.swapIn' : 'step.firstLoad',
        { p: name, mb, t: roundS(t) },
        ['load'],
      );
    }
    push(
      { stage: 'run', time: { ...s.time, cpu: s.time.cpu + QUANTUM_S } },
      'step.run',
      { p: name, q: QUANTUM_S },
      ['run'],
    );
  });
  push({ stage: 'idle', focus: null }, 'step.done', {}, []);
  return steps;
}

export function metrics(s: SwapState) {
  const total = s.time.swap + s.time.cpu;
  return {
    total,
    /** Share of time that is useful CPU work, ignoring the unavoidable first load of each program. */
    efficiency: total === 0 ? 1 : s.time.cpu / total,
  };
}
