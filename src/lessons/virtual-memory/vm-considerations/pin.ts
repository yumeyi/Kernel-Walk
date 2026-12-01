import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * I/O interlock: process A reads from a device into one of its pages by DMA. While A sleeps, process C
 * faults and the (global) replacement picks a victim. Without a pin bit the buffer frame looks idle and
 * is chosen: the DMA then writes into a frame that belongs to C. With the pin bit the frame is skipped.
 * A fixed 3-frame scenario; `locked` toggles the pin.
 */

export interface PinInput {
  locked: boolean;
}

export const FRAME_COUNT = 3;
export type PinStage =
  | 'start'
  | 'syscall'
  | 'dma'
  | 'switch'
  | 'fault'
  | 'victim'
  | 'skip'
  | 'load'
  | 'done'
  | 'corrupt';

export interface FrameState {
  /** What the frame holds. */
  owner: 'A' | 'C' | null;
  page: string;
  /** A's I/O buffer lives here. */
  buffer: boolean;
  pinned: boolean;
  /** Time of last use (for LRU). */
  last: number;
}

export interface PinState {
  index: number;
  stage: PinStage;
  frames: FrameState[];
  /** Frame the DMA controller is targeting, or null. */
  dma: number | null;
  focus: number | null;
  corrupted: boolean;
  running: 'A' | 'C' | null;
}

const BASE: FrameState[] = [
  { owner: 'A', page: 'A0', buffer: false, pinned: false, last: 4 },
  { owner: 'A', page: 'A1', buffer: true, pinned: false, last: 1 },
  { owner: 'C', page: 'C0', buffer: false, pinned: false, last: 5 },
];

export function simulatePin(raw: PinInput): Trace<PinState, StringKey> {
  const locked = !!raw?.locked;
  const steps: Step<PinState, StringKey>[] = [];
  let s: PinState = {
    index: -1,
    stage: 'start',
    frames: BASE,
    dma: null,
    focus: null,
    corrupted: false,
    running: 'A',
  };
  const push = (
    patch: Partial<PinState>,
    key: StringKey,
    params: Record<string, string | number>,
    marks: string[],
  ) => {
    s = { ...s, ...patch };
    Object.freeze(s.frames);
    Object.freeze(s);
    steps.push({ state: s, narration: { key, params }, marks });
  };
  const set = (i: number, p: Partial<FrameState>) =>
    s.frames.map((f, k) => (k === i ? { ...f, ...p } : f));

  push({}, 'pin.start', { frames: FRAME_COUNT }, []);
  push({ stage: 'syscall', focus: 1 }, 'pin.syscall', { f: 1 }, ['syscall']);
  if (locked)
    push({ stage: 'syscall', frames: set(1, { pinned: true }), focus: 1 }, 'pin.lock', { f: 1 }, [
      'pin',
    ]);
  push({ stage: 'dma', dma: 1, running: null }, 'pin.dma', { f: 1 }, ['dma']);
  push({ stage: 'switch', running: 'C' }, 'pin.switch', {}, ['switch']);
  push({ stage: 'fault', frames: s.frames, focus: null }, 'pin.fault', { page: 'C1' }, ['fault']);
  // LRU: the buffer frame has the oldest last-use time unless it is pinned.
  const cand = s.frames.map((f, i) => ({ f, i })).sort((a, b) => a.f.last - b.f.last);
  if (locked) {
    push({ stage: 'skip', focus: 1 }, 'pin.skip', { f: 1 }, ['skip']);
    const v = cand.find((c) => !c.f.pinned)!.i;
    push({ stage: 'victim', focus: v }, 'pin.victimOther', { f: v, page: s.frames[v]!.page }, [
      'victim',
    ]);
    push(
      {
        stage: 'load',
        frames: set(v, { owner: 'C', page: 'C1', buffer: false, last: 6 }),
        focus: v,
        running: 'C',
      },
      'pin.load',
      { f: v, page: 'C1' },
      ['replace'],
    );
    push(
      { stage: 'done', frames: set(1, { pinned: false }), dma: null, running: 'A', focus: 1 },
      'pin.completeOk',
      { f: 1 },
      ['unpin', 'complete'],
    );
  } else {
    push({ stage: 'victim', focus: 1 }, 'pin.victimBuffer', { f: 1, page: 'A1' }, ['victim']);
    push(
      {
        stage: 'load',
        frames: set(1, { owner: 'C', page: 'C1', buffer: false, last: 6 }),
        focus: 1,
      },
      'pin.load',
      { f: 1, page: 'C1' },
      ['replace'],
    );
    push(
      {
        stage: 'corrupt',
        dma: null,
        corrupted: true,
        running: 'A',
        frames: set(1, { page: 'C1 ✗' }),
      },
      'pin.completeBad',
      { f: 1 },
      ['complete'],
    );
  }
  return steps;
}
