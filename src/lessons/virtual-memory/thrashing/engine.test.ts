import { describe, expect, it } from 'vitest';
import {
  curveCase,
  curvePoints,
  loop,
  normalizePff,
  normalizeWs,
  PFF_WINDOW,
  pffMetrics,
  simulatePff,
  simulateWs,
  utilization,
  type CurveInput,
} from './engine';
import { codeFor } from './code';
import { PFF_PRESETS, WS_PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';

const CURVE: CurveInput = { memory: 100, wss: 20, blockedPct: 60 };

describe('thrashing engine', () => {
  it('utilization rises with the degree of multiprogramming while memory suffices, then collapses', () => {
    const { points, peak } = curvePoints(CURVE);
    // no thrashing up to n·wss ≤ memory: strictly increasing
    for (let n = 1; n < 5; n++) expect(points[n]!.util).toBeGreaterThan(points[n - 1]!.util);
    expect(peak.n).toBe(5); // 5 × 20 = 100 frames: the last count that fits
    expect(peak.thrashing).toBe(false);
    // beyond the peak it falls and ends near zero
    expect(points.at(-1)!.util).toBeLessThan(peak.util * 0.2);
    expect(points[5]!.util).toBeLessThan(peak.util);
    expect(points[5]!.thrashing).toBe(true);
    // no-thrashing closed form
    expect(utilization(3, CURVE)).toBeCloseTo(1 - 0.6 ** 3, 12);
    // stays within [0, 1], never NaN
    for (const p of points) {
      expect(p.util).toBeGreaterThanOrEqual(0);
      expect(p.util).toBeLessThanOrEqual(1);
    }
  });

  it('clamps curve parameters', () => {
    expect(Number.isFinite(utilization(3, { memory: NaN, wss: 0, blockedPct: 500 }))).toBe(true);
    expect(curvePoints({ memory: 1e9, wss: 2, blockedPct: 10 }).points.length).toBeLessThanOrEqual(
      60,
    );
  });

  it('working set: window of the last Δ references, WSS = distinct pages', () => {
    const t = simulateWs({ delta: 4, frames: 5, procs: [[1, 2, 1, 2, 3, 3, 3, 3]] });
    // time 4 → window 1 2 1 2 → {1,2}; time 5 → 2 1 2 3 → {1,2,3}; time 8 → 3 3 3 3 → {3}
    expect(t[4]!.state.procs[0]!.workingSet).toEqual([1, 2]);
    expect(t[5]!.state.procs[0]!.workingSet).toEqual([1, 2, 3]);
    expect(t[8]!.state.procs[0]!.wss).toBe(1);
    expect(t[1]!.state.procs[0]!.wss).toBe(1); // window shorter than Δ at the start
  });

  it('total demand D = Σ WSS, overload when D > frames; finished processes decay to 0', () => {
    const t = simulateWs({
      delta: 3,
      frames: 4,
      procs: [
        [1, 2, 3, 1, 2, 3],
        [7, 8, 9, 7],
        [5, 5],
      ],
    });
    const s3 = t[3]!.state;
    expect(s3.demand).toBe(3 + 3 + 1); // {1,2,3} + {7,8,9} + {5}
    expect(t[4]!.state.history.demand).toHaveLength(4);
    expect(t.at(-1)!.state.procs[2]!.page).toBeNull(); // process C finished at t = 3
    for (const step of t) expect(step.state.overload).toBe(step.state.demand > 4);
  });

  it('the preset phases push the total demand above memory in the middle only', () => {
    const p = WS_PRESETS[0]!.input;
    const t = simulateWs(p);
    const over = t.map((s) => s.state.overload);
    expect(over.some(Boolean)).toBe(true);
    expect(over[1]).toBe(false);
    expect(over.at(-1)).toBe(false);
    const quiet = simulateWs(WS_PRESETS[1]!.input);
    expect(quiet.every((s) => !s.state.overload)).toBe(true);
  });

  it('PFF grows the allocation during a broad phase and shrinks it afterwards', () => {
    const refs = [...loop([1, 2], 8), ...loop([1, 2, 3, 4, 5, 6], 6), ...loop([1, 2], 10)];
    const t = simulatePff({ refs, lowerPct: 20, upperPct: 60, initialFrames: 2 });
    const frames = t.at(-1)!.state.framesHistory;
    const peak = Math.max(...frames);
    expect(peak).toBeGreaterThan(2);
    expect(frames.at(-1)!).toBeLessThan(peak);
    expect(pffMetrics(t).maxFrames).toBe(peak);
    // never exceeds the limits
    for (const f of frames) {
      expect(f).toBeGreaterThanOrEqual(1);
      expect(f).toBeLessThanOrEqual(10);
    }
    for (const s of t) expect(s.state.resident.length).toBeLessThanOrEqual(s.state.frames);
  });

  it('PFF rate is only reported after a full window; actions follow the bounds', () => {
    const t = simulatePff({
      refs: [1, 2, 3, 4, 5, 6, 7],
      lowerPct: 20,
      upperPct: 60,
      initialFrames: 2,
    });
    for (let i = 1; i < PFF_WINDOW; i++) expect(t[i]!.state.rate).toBeNull();
    expect(t[PFF_WINDOW]!.state.rate).toBe(1); // five faults in a row → 100 %
    expect(t[PFF_WINDOW]!.state.action).toBe('grow');
  });

  it('normalizes and never throws', () => {
    expect(normalizeWs({ delta: 999, frames: -3, procs: [[1], [2], [3], [4]] }).procs).toHaveLength(
      3,
    );
    expect(() => simulateWs({ delta: NaN, frames: NaN, procs: [] })).not.toThrow();
    expect(simulateWs({ delta: 3, frames: 3, procs: [] })).toHaveLength(1);
    const n = normalizePff({
      refs: Array.from({ length: 500 }, (_, i) => i),
      lowerPct: 90,
      upperPct: 10,
      initialFrames: 99,
    });
    expect(n.refs).toHaveLength(80);
    expect(n.upperPct).toBeGreaterThan(n.lowerPct);
    expect(() => simulatePff(n)).not.toThrow();
    expect(
      pffMetrics(simulatePff({ refs: [], lowerPct: 20, upperPct: 60, initialFrames: 3 }))
        .meanFrames,
    ).toBe(0);
  });

  it('presets emit valid string keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of WS_PRESETS) {
      for (const s of simulateWs(p.input)) {
        expect(keys.has(s.narration.key)).toBe(true);
        for (const m of s.marks ?? []) expect(codeFor('workingset').marks[m], m).toBeDefined();
      }
    }
    for (const p of PFF_PRESETS) {
      for (const s of simulatePff(p.input)) {
        expect(keys.has(s.narration.key)).toBe(true);
        for (const m of s.marks ?? []) expect(codeFor('pff').marks[m], m).toBeDefined();
      }
    }
    expect(codeFor('curve').code.length).toBeGreaterThan(0);
  });
  it('PFF warm-up steps highlight the history check, not the rate computation', () => {
    for (const p of PFF_PRESETS)
      for (const st of simulatePff(p.input).slice(1)) {
        if (st.state.rate === null) {
          expect(st.marks).toContain('warmup');
          expect(st.marks).not.toContain('pff');
        } else expect(st.marks).toContain('pff');
      }
    expect(codeFor('pff').marks.warmup).toBeDefined();
  });

  // M-virtual-memory-02 (decision D5): a growing step replaced a page first and left the new frame
  // empty; grow and shrink steps did not say which page was referenced or released
  it('PFF gives a new frame before loading, and names the page of every grow and shrink', () => {
    let grows = 0;
    let shrinks = 0;
    for (const p of PFF_PRESETS) {
      const t = simulatePff(p.input);
      t.slice(1).forEach((s, i) => {
        const prev = t[i]!.state;
        const params = s.narration.params ?? {};
        if (s.state.action === 'grow') {
          grows++;
          expect(params.page, s.narration.key).toBe(s.state.page);
          // nothing was replaced: every page resident before is still resident
          for (const r of prev.resident) expect(s.state.resident).toContain(r);
        }
        if (s.state.action === 'shrink') {
          shrinks++;
          expect(params.page).toBe(s.state.page);
          const gone = prev.resident.filter((r) => !s.state.resident.includes(r));
          if (s.narration.key.endsWith('Free')) expect(gone).toEqual([]);
          else expect(gone).toContain(params.released);
        }
      });
    }
    expect(grows).toBeGreaterThan(0);
    expect(shrinks).toBeGreaterThan(0);
    const t = simulatePff(PFF_PRESETS[0]!.input);
    expect(t.at(-1)!.state.faults).toBe(16); // one fewer than with replace-then-grow (17)
  });

  // M-virtual-memory-03: the sentence said utilization only falls past n = fit, but the peak could
  // lie right of it or at the chart's edge
  it('the curve sentence matches the curve over the whole input range', () => {
    const shown = (u: number) => Math.round(u * 1000);
    for (let memory = 20; memory <= 1000; memory += 20)
      for (let wss = 2; wss <= 200; wss += 7)
        for (const blockedPct of [10, 30, 60, 90]) {
          const c = curvePoints({ memory, wss, blockedPct });
          const kind = curveCase(c);
          const where = `${memory}/${wss}/${blockedPct}`;
          // the peak is the first point at the displayed maximum
          expect(
            c.points.every((p) => shown(p.util) <= shown(c.peak.util)),
            where,
          ).toBe(true);
          expect(
            c.points.find((p) => shown(p.util) === shown(c.peak.util)),
            where,
          ).toBe(c.peak);
          if (kind === 'fit' || kind === 'past') {
            // “beyond the peak (and beyond n = fit) it falls”: never rises again, as displayed
            const after = c.points.filter((p) => p.n >= Math.max(c.peak.n, c.fit));
            after
              .slice(1)
              .forEach((p, i) =>
                expect(shown(p.util), `${where} n=${p.n}`).toBeLessThanOrEqual(
                  shown(after[i]!.util),
                ),
              );
          }
          if (kind === 'fit') expect(c.peak.n, where).toBeLessThanOrEqual(c.fit);
          if (kind === 'past') expect(c.peak.n, where).toBeGreaterThan(c.fit);
          if (kind === 'allFit') expect(c.fit, where).toBeGreaterThanOrEqual(c.points.length);
        }
    expect(curveCase(curvePoints({ memory: 200, wss: 30, blockedPct: 60 }))).toBe('past');
    expect(curveCase(curvePoints({ memory: 1000, wss: 10, blockedPct: 60 }))).toBe('allFit');
  });
});

describe('thrashing start narration (L-virtual-memory-04)', () => {
  it('PFF starting with 1 frame is singular in English', () => {
    const n = simulatePff({ refs: [1, 2], lowerPct: 20, upperPct: 60, initialFrames: 1 })[0]!
      .narration;
    expect(translate(strings.en, n.key, n.params)).toMatch(/starts with 1 frame\./);
    expect(translate(strings['zh-TW'], n.key, n.params)).toMatch(/一開始有 1 個 frame/);
  });
});

describe('Fix16 thrashing narration', () => {
  it('M-U15-01: the none case states the peak without calling 81% low', () => {
    const c = curvePoints({ memory: 20, wss: 21, blockedPct: 10 });
    expect(curveCase(c)).toBe('none');
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(strings[loc]['curve.peakInfoNone']).not.toMatch(/low|很低|thrash/);
      expect(strings[loc]['curve.peakInfoNone']).toContain('{u}');
      expect(strings[loc]['curve.peakInfo']).not.toMatch(/lowers it|只會下降/);
    }
  });

  it('L-U15-02: growing while free frames remain says these are start-up faults', () => {
    const t = simulatePff({
      refs: [1, 2, 3, 4, 5, 1, 2, 3, 4, 5, 1, 1, 1, 1, 1, 1, 1, 1],
      lowerPct: 20,
      upperPct: 60,
      initialFrames: 8,
    });
    const grow = t.find((s) => s.state.action === 'grow')!;
    expect(grow.narration.key).toBe('pff.growFaultSpare');
    expect(strings.en['pff.growFaultSpare']).toMatch(/start-up faults/);
  });
});
