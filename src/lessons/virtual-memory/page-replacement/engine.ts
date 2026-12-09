import type { Step, Trace } from '@/engine/trace';
import type { StringKey } from './strings';

/*
 * Page-replacement simulator: a reference string runs against a fixed number of frames.
 * Conventions (repeated in the lesson text):
 *  - A page loaded by a fault gets reference bit 1 (it was just referenced); a write also sets the
 *    dirty bit. Hits set the reference bit (and the dirty bit for writes).
 *  - FIFO/LFU/MFU ties → the page that was loaded earliest. OPT: a page never used again is the
 *    best victim; among equals the lowest frame index.
 *  - Clock (second chance) and enhanced second chance sweep circularly from a hand that starts at
 *    frame 0 and moves just past each victim.
 *  - Additional-reference-bits (aging): every AGING_INTERVAL references each page's 8-bit history is
 *    shifted right and its reference bit enters at the left; the victim has the smallest history (counting a reference bit that is still set).
 */

export const ALGORITHMS = ['fifo', 'opt', 'lru', 'clock', 'esc', 'arb', 'lfu', 'mfu'] as const;
export type Algorithm = (typeof ALGORITHMS)[number];

export const LIMITS = { minFrames: 1, maxFrames: 8, maxRefs: 60, maxPage: 99 } as const;
export const AGING_INTERVAL = 3;
export const HISTORY_BITS = 8;

export interface Ref {
  page: number;
  write: boolean;
}

export interface PageInput {
  algorithm: Algorithm;
  frames: number;
  refs: Ref[];
}

export interface Slot {
  page: number;
  /** Reference bit. */
  ref: 0 | 1;
  dirty: boolean;
  /** Reference index at which the page was loaded. */
  loaded: number;
  /** Reference index of the latest use. */
  last: number;
  /** Uses since it was loaded. */
  count: number;
  /** 8-bit aging history (0–255). */
  history: number;
}

export interface PageState {
  /** Index of the reference just processed (−1 at the start). */
  index: number;
  page: number | null;
  write: boolean;
  frames: readonly (Slot | null)[];
  fault: boolean;
  /** Frame that received the page (for highlighting). */
  frame: number | null;
  /** Page removed on this step. */
  evicted: { page: number; dirty: boolean } | null;
  faults: number;
  /** Dirty pages written back to disk so far. */
  writebacks: number;
  /** Clock hand (next frame to examine). */
  hand: number;
  /** Reference bits cleared while the hand swept on this step. */
  cleared: number;
  /** Class (ref·2+dirty) of the victim under enhanced second chance. */
  victimClass: number | null;
  /** Aging: the timer ticked just before this step's reference (histories shifted, R bits cleared). */
  ticked: boolean;
}

/**
 * What aging compares when it picks a victim: the history as it would be after one more tick, so a
 * reference bit that is still set counts as the newest (leftmost) bit.
 */
export const agingKey = (s: Pick<Slot, 'history' | 'ref'>) =>
  (s.history >> 1) | (s.ref << (HISTORY_BITS - 1));

/** Clamp and sanitize everything so the engine never throws. */
export function normalize(input: PageInput): PageInput {
  const frames = Math.max(
    LIMITS.minFrames,
    Math.min(LIMITS.maxFrames, Number.isFinite(input.frames) ? Math.round(input.frames) : 3),
  );
  return {
    algorithm: ALGORITHMS.includes(input.algorithm) ? input.algorithm : 'fifo',
    frames,
    refs: input.refs.slice(0, LIMITS.maxRefs).map((r) => ({
      page: Math.max(0, Math.min(LIMITS.maxPage, Math.round(Number.isFinite(r.page) ? r.page : 0))),
      write: !!r.write,
    })),
  };
}

/**
 * "7 0 1w 2" → refs plus the tokens that were rejected (not a page number 0–maxPage,
 * optionally followed by w), so the input panel can tell the learner what it ignored.
 */
export function parseRefsDetailed(text: string): { refs: Ref[]; rejected: string[] } {
  const refs: Ref[] = [];
  const rejected: string[] = [];
  for (const tok of text.split(/[\s,;]+/)) {
    if (tok === '') continue;
    const m = /^(\d+)([wW]?)$/.exec(tok);
    const page = m ? Number(m[1]) : NaN;
    if (m && page <= LIMITS.maxPage) refs.push({ page, write: m[2] !== '' });
    else rejected.push(tok);
  }
  return { refs, rejected };
}

/** "7 0 1w 2" → refs (a trailing w marks a write). Invalid tokens are skipped. */
export function parseRefs(text: string): Ref[] {
  return parseRefsDetailed(text).refs;
}

export function formatRefs(refs: readonly Ref[]): string {
  return refs.map((r) => `${r.page}${r.write ? 'w' : ''}`).join(' ');
}

const bitsToPass = (s: Slot) => (s.ref << 1) | (s.dirty ? 1 : 0);

interface Victim {
  frame: number;
  hand: number;
  cleared: number;
  victimClass: number | null;
  /** Enhanced second chance: the pass (0–3) that found the victim. */
  pass?: number;
}

function chooseVictim(
  algo: Algorithm,
  frames: readonly Slot[],
  now: number,
  hand: number,
  refs: readonly Ref[],
): Victim {
  const n = frames.length;
  const pick = (better: (a: Slot, b: Slot) => boolean): number => {
    let best = 0;
    for (let i = 1; i < n; i++) if (better(frames[i]!, frames[best]!)) best = i;
    return best;
  };
  const byLoad = (a: Slot, b: Slot) => a.loaded < b.loaded;
  let frame = 0;
  let cleared = 0;
  const victimClass: number | null = null;
  switch (algo) {
    case 'fifo':
      frame = pick(byLoad);
      break;
    case 'lru':
      frame = pick((a, b) => a.last < b.last);
      break;
    case 'lfu':
      frame = pick((a, b) => a.count < b.count || (a.count === b.count && byLoad(a, b)));
      break;
    case 'mfu':
      frame = pick((a, b) => a.count > b.count || (a.count === b.count && byLoad(a, b)));
      break;
    case 'arb': {
      frame = pick(
        (a, b) => agingKey(a) < agingKey(b) || (agingKey(a) === agingKey(b) && byLoad(a, b)),
      );
      break;
    }
    case 'opt': {
      const nextUse = (s: Slot) => {
        for (let k = now + 1; k < refs.length; k++) if (refs[k]!.page === s.page) return k;
        return Infinity;
      };
      frame = pick((a, b) => nextUse(a) > nextUse(b));
      break;
    }
    case 'clock': {
      const f = frames as Slot[]; // reference bits are cleared in place
      let h = hand;
      // At most n + 1 looks: after one full sweep every reference bit is clear.
      for (let i = 0; i <= n; i++) {
        if (f[h]!.ref === 0) break;
        f[h]!.ref = 0;
        cleared++;
        h = (h + 1) % n;
      }
      return { frame: h, hand: (h + 1) % n, cleared, victimClass: null };
    }
    case 'esc': {
      const f = frames as Slot[]; // reference bits are cleared in place
      // Record original (ref, dirty) classes before sweeping clears any reference bits.
      const initialClass = f.map(bitsToPass);
      // Pass order: (0,0) without changes, then (0,1) clearing reference bits, then repeat.
      for (let pass = 0; pass < 4; pass++) {
        const want = pass % 2 === 0 ? 0 : 1;
        for (let k = 0; k < n; k++) {
          const i = (hand + k) % n;
          const cls = bitsToPass(f[i]!);
          if (cls === want) {
            return { frame: i, hand: (i + 1) % n, cleared, victimClass: initialClass[i]!, pass };
          }
          if (pass % 2 === 1 && f[i]!.ref === 1) {
            f[i]!.ref = 0;
            cleared++;
          }
        }
      }
      // Unreachable in practice (pass 3 always finds a page); keep the engine total.
      return { frame: hand % n, hand: (hand + 1) % n, cleared, victimClass: null };
    }
  }
  return { frame, hand, cleared, victimClass };
}

export function simulate(raw: PageInput): Trace<PageState, StringKey> {
  const input = normalize(raw);
  const { algorithm, refs } = input;
  const n = input.frames;
  let state: PageState = {
    index: -1,
    page: null,
    write: false,
    frames: Array.from({ length: n }, () => null),
    fault: false,
    frame: null,
    evicted: null,
    faults: 0,
    writebacks: 0,
    hand: 0,
    cleared: 0,
    victimClass: null,
    ticked: false,
  };
  const steps: Step<PageState, StringKey>[] = [
    {
      state,
      narration: { key: refs.length === 0 ? 'step.empty' : 'step.start', params: { n } },
      marks: [],
    },
  ];
  refs.forEach((ref, index) => {
    const slots = state.frames.map((s) => (s ? { ...s } : null));
    // Aging tick before the new reference (after every AGING_INTERVAL references).
    const ticked = algorithm === 'arb' && index > 0 && index % AGING_INTERVAL === 0;
    const tickMarks = ticked ? ['tick'] : [];
    if (ticked) {
      for (const s of slots) {
        if (!s) continue;
        s.history = (s.history >> 1) | (s.ref << (HISTORY_BITS - 1));
        s.ref = 0;
      }
    }
    const hit = slots.findIndex((s) => s?.page === ref.page);
    if (hit >= 0) {
      const s = slots[hit]!;
      slots[hit] = {
        ...s,
        ref: 1,
        dirty: s.dirty || ref.write,
        last: index,
        count: s.count + 1,
      };
      state = {
        ...state,
        index,
        page: ref.page,
        write: ref.write,
        frames: slots,
        fault: false,
        frame: hit,
        evicted: null,
        cleared: 0,
        victimClass: null,
        ticked,
      };
      steps.push({
        state,
        narration: { key: 'step.hit', params: { page: ref.page, frame: hit } },
        marks: [...tickMarks, 'hit'],
      });
      return;
    }
    const fresh: Slot = {
      page: ref.page,
      ref: 1,
      dirty: ref.write,
      loaded: index,
      last: index,
      count: 1,
      history: 0,
    };
    const free = slots.findIndex((s) => s === null);
    if (free >= 0) {
      slots[free] = fresh;
      state = {
        ...state,
        index,
        page: ref.page,
        write: ref.write,
        frames: slots,
        fault: true,
        frame: free,
        evicted: null,
        faults: state.faults + 1,
        cleared: 0,
        victimClass: null,
        ticked,
      };
      steps.push({
        state,
        narration: { key: 'step.free', params: { page: ref.page, frame: free } },
        marks: [...tickMarks, 'free', 'load'],
      });
      return;
    }
    const full = slots as Slot[];
    const v = chooseVictim(algorithm, full, index, state.hand, refs);
    const old = full[v.frame]!;
    // Aging: name the compared value, and the pages that tie on it (Fix16 L-U15-01). After a tick
    // the victim's row is replaced at once, so the narration is where its value stays visible.
    const arbKey = agingKey(old);
    const arbTied =
      algorithm === 'arb'
        ? full.filter((x, i) => i !== v.frame && agingKey(x) === arbKey).map((x) => x.page)
        : [];
    full[v.frame] = fresh;
    state = {
      ...state,
      index,
      page: ref.page,
      write: ref.write,
      frames: full,
      fault: true,
      frame: v.frame,
      evicted: { page: old.page, dirty: old.dirty },
      faults: state.faults + 1,
      writebacks: state.writebacks + (old.dirty ? 1 : 0),
      hand: v.hand,
      cleared: v.cleared,
      victimClass: v.victimClass,
      ticked,
    };
    steps.push({
      state,
      narration: {
        key: arbTied.length > 0 ? 'evict.arbTie' : (`evict.${algorithm}` as StringKey),
        params: {
          page: ref.page,
          victim: old.page,
          bits: arbKey.toString(2).padStart(HISTORY_BITS, '0'),
          pages: [old.page, ...arbTied],
          frame: v.frame,
          cleared: v.cleared,
          r: (v.victimClass ?? 0) >> 1,
          d: (v.victimClass ?? 0) & 1,
        },
      },
      // light the sweep only if it cleared bits, and the write-back only for a dirty victim
      // enhanced second chance lights the passes it ran (the one that found the victim last)
      marks: [
        ...tickMarks,
        ...(algorithm === 'clock' && v.cleared > 0 ? ['clear'] : []),
        ...(algorithm === 'esc'
          ? Array.from({ length: (v.pass ?? 0) + 1 }, (_, k) => `esc-${k + 1}`)
          : ['victim']),
        ...(old.dirty ? ['writeback'] : []),
        'load',
      ],
    });
  });
  return steps;
}

export interface PageMetrics {
  faults: number;
  hits: number;
  refs: number;
  hitRatio: number;
  writebacks: number;
}

export function metrics(trace: Trace<PageState, StringKey>): PageMetrics {
  const s = trace[trace.length - 1]!.state;
  const refs = s.index + 1;
  return {
    faults: s.faults,
    hits: refs - s.faults,
    refs,
    hitRatio: refs === 0 ? 0 : (refs - s.faults) / refs,
    writebacks: s.writebacks,
  };
}

export function compareAll(input: PageInput): { algorithm: Algorithm; metrics: PageMetrics }[] {
  return ALGORITHMS.map((algorithm) => ({
    algorithm,
    metrics: metrics(simulate({ ...input, algorithm })),
  }));
}
