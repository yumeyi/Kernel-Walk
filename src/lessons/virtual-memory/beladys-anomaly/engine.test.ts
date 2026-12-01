import { describe, expect, it } from 'vitest';
import { createRng } from '@/engine/rng';
import { translate } from '@/i18n/locales';
import { simulate as replacement, type Algorithm as PrAlgorithm } from '../page-replacement/engine';
import { code } from './code';
import {
  ALGORITHMS,
  EXPERIMENT,
  LIMITS,
  SEARCH,
  anomalyFrames,
  experiment,
  faultCurve,
  findAnomaly,
  firstViolation,
  formatPages,
  inclusionTrace,
  normalizePages,
  parsePages,
  run,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const BELADY = parsePages('1 2 3 4 1 2 5 1 2 3 4 5');

describe('Belady’s anomaly', () => {
  it('FIFO on the classic string: 9 faults with 3 frames, 10 with 4 (the anomaly)', () => {
    expect(run('fifo', BELADY, 3).faults).toBe(9);
    expect(run('fifo', BELADY, 4).faults).toBe(10);
    expect(anomalyFrames(faultCurve('fifo', BELADY, 8))).toEqual([4]);
  });

  it('LRU and OPT on the same string: 10 / 8 and 7 / 6, never an increase', () => {
    expect(faultCurve('lru', BELADY, 8)).toEqual([12, 12, 10, 8, 5, 5, 5, 5]);
    expect(faultCurve('opt', BELADY, 8)).toEqual([12, 9, 7, 6, 5, 5, 5, 5]);
  });

  it('matches the page-replacement lesson’s engine on fault counts and (FIFO, LRU) memory sets', () => {
    const rng = createRng(5);
    for (let n = 0; n < 60; n++) {
      const pages = Array.from({ length: 25 }, () => rng.int(0, 9));
      for (const algo of ALGORITHMS) {
        for (const k of [1, 2, 3, 5, 8]) {
          const mine = run(algo, pages, k);
          const theirs = replacement({
            algorithm: algo as PrAlgorithm,
            frames: k,
            refs: pages.map((page) => ({ page, write: false })),
          });
          const last = theirs.at(-1)!.state;
          expect(mine.faults, `${algo} k=${k}`).toBe(last.faults);
          if (algo !== 'opt') {
            theirs.slice(1).forEach((step, i) => {
              const set = step.state.frames
                .filter((f) => f !== null)
                .map((f) => f!.page)
                .sort((a, b) => a - b);
              expect(mine.sets[i]).toEqual(set);
            });
          }
        }
      }
    }
  });

  it('LRU and OPT satisfy the inclusion property on random strings; FIFO breaks it on the classic one', () => {
    const rng = createRng(9);
    for (let n = 0; n < 300; n++) {
      const pages = Array.from({ length: 30 }, () => rng.int(1, 8));
      for (const algo of ['lru', 'opt'] as const)
        for (let k = 1; k < LIMITS.maxFrames; k++)
          expect(firstViolation(algo, pages, k), `${algo} k=${k} ${formatPages(pages)}`).toBeNull();
    }
    expect(firstViolation('fifo', BELADY, 3)).toBe(6); // after reference 7 (page 5)
    expect(firstViolation('lru', BELADY, 3)).toBeNull();
  });

  it('a stack algorithm never has an anomaly: fault curves of LRU and OPT never go up', () => {
    const rng = createRng(21);
    for (let n = 0; n < 500; n++) {
      const pages = Array.from({ length: 40 }, () => rng.int(1, 10));
      for (const algo of ['lru', 'opt'] as const)
        expect(anomalyFrames(faultCurve(algo, pages, 8)), algo).toEqual([]);
    }
  });

  it('OPT never has more faults than FIFO or LRU with the same number of frames', () => {
    const rng = createRng(33);
    for (let n = 0; n < 200; n++) {
      const pages = Array.from({ length: 30 }, () => rng.int(1, 7));
      const opt = faultCurve('opt', pages, 8);
      const fifo = faultCurve('fifo', pages, 8);
      const lru = faultCurve('lru', pages, 8);
      opt.forEach((v, i) => {
        expect(v).toBeLessThanOrEqual(fifo[i]!);
        expect(v).toBeLessThanOrEqual(lru[i]!);
      });
    }
  });

  it('the search finds an anomalous string deterministically and it is a real FIFO anomaly', () => {
    const a = findAnomaly(1);
    const b = findAnomaly(1);
    expect(a).not.toBeNull();
    expect(a).toEqual(b);
    expect(a!.pages).toHaveLength(SEARCH.length);
    expect(anomalyFrames(faultCurve('fifo', a!.pages, SEARCH.maxFrames))).toEqual(a!.at);
    expect(anomalyFrames(faultCurve('lru', a!.pages, SEARCH.maxFrames))).toEqual([]);
    expect(anomalyFrames(faultCurve('opt', a!.pages, SEARCH.maxFrames))).toEqual([]);
  });

  it('the experiment finds FIFO anomalies but none for LRU and OPT', () => {
    const e = experiment();
    expect(e.strings).toBe(EXPERIMENT.strings);
    expect(e.anomalous.fifo).toBeGreaterThan(0);
    expect(e.anomalous.lru).toBe(0);
    expect(e.anomalous.opt).toBe(0);
  });

  it('inclusion trace: step count, counters and a violation step in the right place', () => {
    const t = inclusionTrace('fifo', BELADY, 3);
    expect(t).toHaveLength(BELADY.length + 1);
    const last = t.at(-1)!.state;
    expect(last.smallFaults).toBe(9);
    expect(last.bigFaults).toBe(10);
    expect(t[7]!.narration.key).toBe('step.violation');
    expect(t[7]!.state.violation.length).toBeGreaterThan(0);
  });

  it('narration counts pages and frames with singular forms and a locale page list (phase 4 class)', () => {
    const v = inclusionTrace('fifo', BELADY, 3)[7]!.narration;
    expect(v.params!.n).toBe((v.params!.miss as number[]).length);
    const one = { ...v.params, miss: [5], n: 1 };
    expect(translate(strings.en, v.key, one, ', ')).toMatch(/page 5 is in the 3-frame memory/);
    expect(translate(strings['zh-TW'], v.key, { ...v.params, miss: [1, 5], n: 2 }, '、')).toMatch(
      /2 個 page（1、5）/,
    );
    const start = inclusionTrace('fifo', BELADY, 1)[0]!.narration;
    expect(translate(strings.en, start.key, start.params, ', ')).toMatch(/memory of 1 frame with/);
  });

  it('eviction order: FIFO lists pages by arrival, the first is the next victim; LRU by recency', () => {
    const fifo = inclusionTrace('fifo', BELADY, 3)[7]!.state; // after reference 7 (page 5)
    expect(fifo.smallOrder).toEqual([1, 2, 5]);
    expect(fifo.bigOrder).toEqual([2, 3, 4, 5]);
    const lru = inclusionTrace('lru', BELADY, 3)[7]!.state;
    expect(lru.smallOrder).toEqual([1, 2, 5]); // 1 and 2 were used at references 5 and 6
    for (const s of inclusionTrace('opt', BELADY, 3).slice(1))
      expect([...s.state.smallOrder].sort((a, b) => a - b)).toEqual(s.state.small);
  });

  it('mixed preset: FIFO 14, LRU 11, OPT 9 faults with 3 frames, and no anomaly up to 8 frames', () => {
    const p = PRESETS.find((x) => x.id === 'mixed')!.pages;
    expect([run('fifo', p, 3).faults, run('lru', p, 3).faults, run('opt', p, 3).faults]).toEqual([
      14, 11, 9,
    ]);
    const curve = faultCurve('fifo', p, LIMITS.maxFrames);
    expect(curve.slice(0, 7)).toEqual([20, 15, 14, 10, 8, 6, 6]);
    expect(anomalyFrames(curve)).toEqual([]);
  });

  it('code marks: cold faults load, only full memories evict, only LRU touches on a hit', () => {
    const marks = (algo: 'fifo' | 'lru' | 'opt') =>
      inclusionTrace(algo, BELADY, 3)
        .slice(1)
        .map((s) => s.marks![0]);
    expect(marks('fifo').slice(0, 3)).toEqual(['load', 'load', 'load']); // 1 2 3: free frames
    expect(marks('fifo')[3]).toBe('fifo-evict'); // 4 evicts in the 3-frame memory
    const hits = (algo: 'fifo' | 'lru') =>
      inclusionTrace(algo, [1, 1, 2, 2], 3)
        .slice(1)
        .map((s) => s.marks![0]);
    expect(hits('fifo')).toEqual(['load', 'hit', 'load', 'hit']);
    expect(hits('lru')).toEqual(['load', 'lru-touch', 'load', 'lru-touch']);
  });

  it('every narration key is reachable from the presets', () => {
    const seen = new Set<string>();
    for (const p of PRESETS)
      for (const algo of ALGORITHMS)
        for (let k = 1; k < LIMITS.maxFrames; k++)
          for (const s of inclusionTrace(algo, p.pages, k)) seen.add(s.narration.key);
    for (const key of [
      'step.start',
      'step.bothHit',
      'step.bothFault',
      'step.smallFault',
      'step.bigFault',
      'step.violation',
    ])
      expect(seen.has(key), key).toBe(true);
  });

  it('normalizes and parses input; never throws on extreme values', () => {
    expect(parsePages('1, 2 x 3;4 1000 -5')).toEqual([1, 2, 3, 4]);
    expect(normalizePages(Array.from({ length: 80 }, () => 500))).toHaveLength(LIMITS.maxRefs);
    for (const algo of ALGORITHMS) {
      expect(() => run(algo, [], 3)).not.toThrow();
      expect(() => run(algo, [NaN, 1e9, -4], NaN)).not.toThrow();
      expect(() => inclusionTrace(algo, [1, 2, 3], 99)).not.toThrow();
      expect(inclusionTrace(algo, [], 2)[0]!.narration.key).toBe('step.empty');
    }
  });

  it('every preset and algorithm emits valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const algo of ALGORITHMS)
        for (const step of inclusionTrace(algo, p.pages, 3)) {
          expect(keys.has(step.narration.key), step.narration.key).toBe(true);
          for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
        }
  });
  it('a reference where only the larger memory faults is narrated as an extra fault, even with inclusion broken', () => {
    const t = inclusionTrace('fifo', BELADY, 3);
    for (const st of t) {
      const extra = st.state.bigFault && !st.state.smallFault;
      if (extra) expect(st.narration.key).toMatch(/^step\.bigFault/);
      if (st.narration.key === 'step.violation') expect(extra).toBe(false);
    }
    expect(t.some((st) => st.narration.key === 'step.bigFaultViolation')).toBe(true);
  });
});
