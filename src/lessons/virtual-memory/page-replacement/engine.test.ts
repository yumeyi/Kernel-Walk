import { describe, expect, it } from 'vitest';
import {
  agingKey,
  ALGORITHMS,
  compareAll,
  formatRefs,
  LIMITS,
  metrics,
  normalize,
  parseRefs,
  parseRefsDetailed,
  simulate,
  type Algorithm,
  type PageInput,
} from './engine';
import { codeFor } from './code';
import { PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';

const BELADY = parseRefs('1 2 3 4 1 2 5 1 2 3 4 5');
const MIXED = PRESETS.find((p) => p.id === 'mixed')!.input.refs;

const faults = (algorithm: Algorithm, frames: number, refs = BELADY) =>
  metrics(simulate({ algorithm, frames, refs })).faults;

describe('page-replacement engine', () => {
  it('reproduces the preset fault counts', () => {
    // Belady's reference string
    expect(faults('fifo', 3)).toBe(9);
    expect(faults('fifo', 4)).toBe(10); // more frames, more faults
    expect(faults('opt', 4)).toBe(6);
    expect(faults('lru', 4)).toBe(8);
    // Our mixed string with 3 frames
    expect(faults('fifo', 3, MIXED)).toBe(14);
    expect(faults('lru', 3, MIXED)).toBe(11);
    expect(faults('opt', 3, MIXED)).toBe(9);
  });

  it('OPT never faults more than any other algorithm', () => {
    for (const frames of [1, 2, 3, 4, 5]) {
      for (const refs of [BELADY, MIXED]) {
        const best = faults('opt', frames, refs);
        for (const a of ALGORITHMS)
          expect(faults(a, frames, refs), `${a}/${frames}`).toBeGreaterThanOrEqual(best);
      }
    }
  });

  it('every algorithm faults at least once per distinct page and at most once per reference', () => {
    const distinct = new Set(MIXED.map((r) => r.page)).size;
    for (const a of ALGORITHMS) {
      const f = faults(a, 3, MIXED);
      expect(f, a).toBeGreaterThanOrEqual(distinct);
      expect(f, a).toBeLessThanOrEqual(MIXED.length);
    }
  });

  it('with at least as many frames as pages only cold-start faults remain', () => {
    for (const a of ALGORITHMS) expect(faults(a, 5, BELADY)).toBe(5);
  });

  it('clock degenerates to FIFO when every page is referenced, and second chance saves a hot page', () => {
    // frames 3: 1 2 3 4 → all bits 1, sweep clears them and evicts page 1 (like FIFO)
    const t = simulate({ algorithm: 'clock', frames: 3, refs: parseRefs('1 2 3 4') });
    expect(t.at(-1)!.state.evicted!.page).toBe(1);
    expect(t.at(-1)!.state.cleared).toBe(3);
    expect(t.at(-1)!.state.hand).toBe(1);
  });

  it('enhanced second chance prefers a clean unreferenced page over a dirty one', () => {
    // 1w and 2 are resident; 3 forces a choice. After the (0,1) pass clears bits, (0,0)=page 2 goes.
    const t = simulate({ algorithm: 'esc', frames: 2, refs: parseRefs('1w 2 3') });
    const step = t.at(-1)!;
    const last = step.state;
    expect(last.evicted).toEqual({ page: 2, dirty: false });
    expect(last.victimClass).toBe(2);
    expect(step.narration.params).toMatchObject({ r: 1, d: 0 });
    expect(last.writebacks).toBe(0);
    expect(last.frames.map((s) => s?.page)).toEqual([1, 3]);
  });

  it('enhanced second chance falls through to pass 3 when every frame is (1,1)', () => {
    // all three pages referenced and dirty: pass 2 clears the reference bits, pass 3 takes frame 0
    const t = simulate({ algorithm: 'esc', frames: 3, refs: parseRefs('1w 2w 3w 4') });
    const step = t.at(-1)!;
    const last = step.state;
    expect(last.evicted).toEqual({ page: 1, dirty: true });
    expect(last.victimClass).toBe(3);
    expect(step.narration.params).toMatchObject({ r: 1, d: 1 });
    expect(last.writebacks).toBe(1);
    expect(last.cleared).toBe(3);
  });

  it('enhanced second chance also reports pre-existing class 0 and class 1 victims accurately', () => {
    // 1w 2 3 leaves frame 0 as (0,1)=class 1 and frame 1 as (1,0)=class 2; ref 4 evicts frame 0
    const t1 = simulate({ algorithm: 'esc', frames: 2, refs: parseRefs('1w 2 3 4') }).at(-1)!;
    expect(t1.state.evicted).toEqual({ page: 1, dirty: true });
    expect(t1.state.victimClass).toBe(1);
    expect(t1.narration.params).toMatchObject({ r: 0, d: 1 });

    // 1 2 3 clears frame 1 to (0,0)=class 0; ref 4 immediately evicts frame 1
    const t0 = simulate({ algorithm: 'esc', frames: 2, refs: parseRefs('1 2 3 4') }).at(-1)!;
    expect(t0.state.evicted).toEqual({ page: 2, dirty: false });
    expect(t0.state.victimClass).toBe(0);
    expect(t0.narration.params).toMatchObject({ r: 0, d: 0 });
  });

  it('counts a write-back only when a dirty page is evicted', () => {
    const t = simulate({ algorithm: 'fifo', frames: 1, refs: parseRefs('1w 2 3w 4') });
    expect(t.at(-1)!.state.writebacks).toBe(2); // pages 1 and 3 were dirty
  });

  it('LFU and MFU choose by use count', () => {
    const refs = parseRefs('1 1 1 2 2 3');
    expect(
      simulate({ algorithm: 'lfu', frames: 3, refs: [...refs, ...parseRefs('4')] }).at(-1)!.state
        .evicted!.page,
    ).toBe(3);
    expect(
      simulate({ algorithm: 'mfu', frames: 3, refs: [...refs, ...parseRefs('4')] }).at(-1)!.state
        .evicted!.page,
    ).toBe(1);
  });

  it('additional-reference-bits ages histories every AGING_INTERVAL references', () => {
    const t = simulate({ algorithm: 'arb', frames: 3, refs: parseRefs('1 2 3 1 2 4') });
    const slots = t.at(-1)!.state.frames;
    // at the tick before the 4th reference all pages had ref=1 → history 128 and ref cleared; pages
    // 1 and 2 were referenced again afterwards, page 3 was not, so page 3 is evicted.
    expect(t.at(-1)!.state.evicted!.page).toBe(3);
    expect(slots.find((s) => s?.page === 1)!.history).toBe(128);
  });

  it('parses, formats and clamps input without throwing', () => {
    expect(parseRefs('1, 2w 3 x 100 4W')).toEqual([
      { page: 1, write: false },
      { page: 2, write: true },
      { page: 3, write: false },
      { page: 4, write: true },
    ]);
    expect(parseRefsDetailed(' 1 2 x -3 99999 150 99w ')).toEqual({
      refs: [
        { page: 1, write: false },
        { page: 2, write: false },
        { page: 99, write: true },
      ],
      rejected: ['x', '-3', '99999', '150'],
    });
    expect(parseRefsDetailed('7 0 1w 2').rejected).toEqual([]);
    expect(formatRefs(parseRefs('1 2w'))).toBe('1 2w');
    const wild: PageInput = {
      algorithm: 'esc',
      frames: 999,
      refs: Array.from({ length: 500 }, (_, i) => ({ page: i * 7 - 20, write: i % 2 === 0 })),
    };
    const n = normalize(wild);
    expect(n.frames).toBe(LIMITS.maxFrames);
    expect(n.refs).toHaveLength(LIMITS.maxRefs);
    for (const a of ALGORITHMS) expect(() => simulate({ ...wild, algorithm: a })).not.toThrow();
    expect(simulate({ algorithm: 'lru', frames: NaN, refs: [] })).toHaveLength(1);
    expect(metrics(simulate({ algorithm: 'lru', frames: 3, refs: [] })).hitRatio).toBe(0);
  });

  it('compareAll covers every algorithm', () => {
    expect(
      compareAll({ algorithm: 'fifo', frames: 3, refs: BELADY }).map((c) => c.algorithm),
    ).toEqual([...ALGORITHMS]);
  });

  it('every preset emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS) {
      for (const a of ALGORITHMS) {
        const code = codeFor(a);
        for (const step of simulate({ ...p.input, algorithm: a })) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${a}:${m}`).toBeDefined();
        }
      }
    }
  });

  // M-virtual-memory-01: aging's victim was not the page with the smallest History shown, and the
  // timer tick happened unseen inside the step
  it('aging evicts the smallest Compared value of the previous step and marks its timer ticks', () => {
    const t = simulate({ algorithm: 'arb', frames: 3, refs: MIXED });
    const code = codeFor('arb');
    t.forEach((s, i) => {
      if (i === 0) return;
      expect(s.marks?.includes('tick'), `step ${i}`).toBe(s.state.ticked);
      for (const m of s.marks ?? []) expect(code.marks[m], m).toBeDefined();
      if (!s.state.evicted) return;
      // the comparison uses the frames as they are after this step's tick, before the load
      const before = (
        s.state.ticked
          ? t[i - 1]!.state.frames.map((f) => f && { ...f, history: agingKey(f), ref: 0 as const })
          : t[i - 1]!.state.frames
      )!;
      const keys = before.map((f) => agingKey(f!));
      expect(keys[s.state.frame!], `step ${i}`).toBe(Math.min(...keys));
    });
    expect(t.some((s) => s.state.ticked)).toBe(true);
    expect(t[5]!.narration.key).toMatch(/^evict\.arb(Tie)?$/);
    expect(t[5]!.narration.params?.victim).toBe(6);
    // the table before that step shows page 6 with the smallest Compared value
    const prev = t[4]!.state.frames;
    const six = prev.findIndex((f) => f?.page === 6);
    expect(agingKey(prev[six]!)).toBe(Math.min(...prev.map((f) => agingKey(f!))));
  });

  // L-virtual-memory-01: a (0,1) victim lit the line that says “(0,0): best victim”
  it('enhanced second chance lights the passes it ran, up to the one that found the victim', () => {
    const t = simulate({
      algorithm: 'esc',
      frames: 3,
      refs: parseRefs('1w 2w 3w 4w 1w 2w 5 1 2 3 4 5'),
    });
    const code = codeFor('esc');
    const lines = code.code.split('\n');
    let deep = false;
    for (const s of t) {
      if (!s.state.evicted) continue;
      const passes = (s.marks ?? []).filter((m) => m.startsWith('esc-'));
      const cls = s.state.victimClass!;
      // the last pass run names the class the victim had when it was found (ref bit maybe cleared)
      const lastLine = lines[code.marks[passes.at(-1)!]![0]! - 1]!;
      expect(lastLine).toMatch((cls & 1) === 1 ? /0, 1\)/ : /0, 0\)/);
      deep ||= passes.length > 1;
    }
    expect(deep).toBe(true);
  });
});

describe('Fix9: singular in English', () => {
  it('one frame and one fault are singular', () => {
    const t = simulate({ algorithm: 'fifo', frames: 1, refs: parseRefs('1 2') });
    const first = translate(strings.en, t[0]!.narration.key, t[0]!.narration.params);
    expect(first).toContain('1 empty frame.');
    expect(translate(strings.en, 'vs.title', { alg: 'LRU', n: 1 })).toContain('1 fault so far');
  });
});

// Fix16 L-U15-01: after a tick the victim's row is replaced at once, so the narration names its
// compared value, and the pages that tie on it
describe('aging names the compared value', () => {
  it('a tie after a tick says which pages share the value and why the older one goes', () => {
    const t = simulate({
      algorithm: 'arb',
      frames: 5,
      refs: parseRefs('6 3 1 1 6 4 5 5 3 6 7 6 3 5 4 6 1 1 2 2 6 2 1 6 7'),
    });
    const step = t[25]!;
    expect(step.state.ticked).toBe(true);
    expect(step.narration.key).toBe('evict.arbTie');
    expect(step.narration.params).toMatchObject({ victim: 3, bits: '00001010' });
    expect(step.narration.params?.pages).toEqual(expect.arrayContaining([3, 5]));
    for (const s of t)
      if (s.narration.key === 'evict.arb')
        expect(String(s.narration.params?.bits)).toMatch(/^[01]{8}$/);
  });
});
