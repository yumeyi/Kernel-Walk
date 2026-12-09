import contentEn from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import { code } from './code';
import {
  HEAVY_RATIO,
  LIMITS,
  SWITCH_MS,
  normalize,
  simulate,
  stopcopyMs,
  type Input,
} from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';
import { translate } from '@/i18n/locales';

const base: Input = {
  memoryMB: 4096,
  bandwidthMBps: 1000,
  dirtyMBps: 200,
  thresholdMB: 50,
  maxRounds: 30,
  throttlePct: 0,
};
const final = (i: Partial<Input>) => simulate({ ...base, ...i }).at(-1)!.state;

describe('live migration (pre-copy)', () => {
  it('classic numbers: 4096 MB, 1000 MB/s, dirty 200 MB/s, threshold 50 → rounds shrink by 5× each', () => {
    const f = final({});
    expect(f.rounds).toHaveLength(3);
    expect(f.rounds.map((r) => r.sent)).toEqual([
      4096,
      expect.closeTo(819.2, 6),
      expect.closeTo(163.84, 6),
    ]);
    expect(f.rounds.at(-1)!.dirtied).toBeCloseTo(32.768, 6);
    expect(f.downtimeMs).toBeCloseTo(32.768 + SWITCH_MS, 6);
    expect(f.sentMB).toBeCloseTo(4096 + 819.2 + 163.84 + 32.768, 6);
    expect(f.converged).toBe(true);
  });

  it('downtime is far below stop-and-copy of the whole VM (4.096 s)', () => {
    expect(final({}).downtimeMs!).toBeLessThan(100);
    expect(4096 / 1000).toBeGreaterThan(4);
  });

  it('a read-only guest needs just one round', () => {
    const f = final({ dirtyMBps: 0 });
    expect(f.rounds).toHaveLength(1);
    expect(f.downtimeMs).toBeCloseTo(SWITCH_MS, 6);
  });

  it('a guest that dirties faster than the network cannot converge: forced stop-and-copy of all memory', () => {
    const f = final({ dirtyMBps: 1200 });
    expect(f.converged).toBe(false);
    expect(f.rounds).toHaveLength(1);
    expect(f.downtimeMs!).toBeGreaterThan(4000);
  });

  it('auto-converge throttling lowers the dirty rate so the copy converges', () => {
    const f = final({ dirtyMBps: 1200, throttlePct: 60 });
    expect(f.converged).toBe(true);
    expect(f.downtimeMs!).toBeLessThan(200);
  });

  it('a busy guest hits the round limit and stops with a larger downtime', () => {
    const f = final({ dirtyMBps: 900 });
    expect(f.rounds).toHaveLength(30);
    expect(f.converged).toBe(false);
    expect(f.downtimeMs!).toBeGreaterThan(100);
  });

  // Fix4 phase 4 (plural class): the stop step said "after 1 round(s)"; the count is now `{n}`
  // and English picks the singular variant.
  it('the stop narration counts rounds with {n} and uses the singular for one round', () => {
    const stop = (i: Partial<Input>) =>
      simulate({ ...base, ...i }).find((s) => s.state.phase === 'stop')!.narration;
    const one = stop({ dirtyMBps: 0 });
    expect(one.key).toBe('step.stop');
    expect(one.params?.n).toBe(1);
    expect(translate(strings.en, one.key, one.params)).toContain('after 1 round.');
    const limit = stop({ dirtyMBps: 900, maxRounds: 1 });
    expect(limit.key).toBe('step.limit');
    expect(translate(strings.en, limit.key, limit.params)).toContain('1 round has run');
    expect(translate(strings.en, 'step.stop', stop({}).params)).toContain('after 3 rounds.');
  });

  it('total data sent is the geometric series M·(1 + r + r² + …) for r = dirty / bandwidth < 1', () => {
    const f = final({ dirtyMBps: 500, thresholdMB: 1 });
    const r = 0.5;
    expect(f.sentMB).toBeGreaterThan(4096);
    expect(f.sentMB).toBeLessThan((4096 / (1 - r)) * 1.001);
  });

  it('never throws, always terminates and never reports negative or non-finite numbers on worst-case inputs', () => {
    const worst: Partial<Input>[] = [
      { memoryMB: 65536, bandwidthMBps: 10, dirtyMBps: 10000, maxRounds: 30 },
      { memoryMB: 256, bandwidthMBps: 10000, dirtyMBps: 0, thresholdMB: 1024 },
      {
        memoryMB: Number.NaN,
        bandwidthMBps: -5,
        dirtyMBps: Infinity,
        thresholdMB: 0,
        maxRounds: 999,
        throttlePct: 500,
      },
    ];
    for (const w of worst) {
      const t = simulate({ ...base, ...w });
      expect(t.length).toBeLessThanOrEqual(30 + 5);
      const f = t.at(-1)!.state;
      for (const v of [f.elapsedSeconds, f.sentMB, f.downtimeMs!]) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
    }
    const n = normalize({ ...base, memoryMB: 1e9, throttlePct: -3 });
    expect(n.memoryMB).toBe(LIMITS.memoryMB[1]);
    expect(n.throttlePct).toBe(0);
    // The stop-copy threshold always stays below the guest's memory.
    const small = normalize({ ...base, memoryMB: 256, thresholdMB: 1024 });
    expect(small.thresholdMB).toBeLessThan(small.memoryMB);
  });

  it('every preset step emits valid strings keys and code marks', () => {
    const keys = new Set(Object.keys(strings.en));
    for (const p of PRESETS)
      for (const step of simulate(p.input)) {
        expect(keys.has(step.narration.key), `${p.id}:${step.narration.key}`).toBe(true);
        for (const m of step.marks ?? []) expect(code.marks[m], `${p.id}:${m}`).toBeDefined();
      }
  });
  it('the switch step highlights resume, redirect and release; the summary highlights nothing', () => {
    for (const p of PRESETS) {
      const t = simulate(p.input);
      expect(t.at(-1)!.marks, p.id).toEqual([]);
    }
    expect(code.marks.switch).toHaveLength(3);
  });
});

describe('live-migration lesson text', () => {
  it('counts steps 3 and 4 as downtime', () => {
    expect(contentEn).toContain('Only steps 3 and 4 count as **downtime**');
  });

  // Fix4 M-virtualization-03: hitting the round limit was summed up as "pre-copy helped little",
  // although the busy preset's downtime (203.6 ms) is a twentieth of stop-and-copy (4.1 s).
  it('the round limit and non-convergence have their own narration and summary', () => {
    const busy = simulate({ ...base, dirtyMBps: 900 });
    expect(busy.map((s) => s.narration.key)).toEqual(
      expect.arrayContaining(['step.limit', 'step.resultLimit']),
    );
    expect(busy.at(-1)!.narration.params?.ratio).toBeGreaterThan(9);
    const never = simulate({ ...base, dirtyMBps: 1200 });
    expect(never.map((s) => s.narration.key)).toEqual(
      expect.arrayContaining(['step.stall', 'step.resultStall']),
    );
    const typical = simulate(base);
    expect(typical.map((s) => s.narration.key)).toEqual(
      expect.arrayContaining(['step.stop', 'step.result']),
    );
    expect(strings.en['step.resultLimit']).not.toMatch(/helped little/);
  });
  // Fix4 L-virtualization-03: d_eff = 999.9999999999998 stayed just under the bandwidth, so no
  // round shrank the set and yet pre-copy ran all 30 rounds.
  it('a throttled rate equal to the bandwidth stops at once, like the same rate unthrottled', () => {
    for (const [dirtyMBps, throttlePct] of [
      [10000, 90],
      [5000, 80],
      [1000, 0],
    ] as const) {
      const t = simulate({ ...base, dirtyMBps, throttlePct });
      expect(t.at(-1)!.state.rounds, `${dirtyMBps}/${throttlePct}`).toHaveLength(1);
      expect(t.some((s) => s.narration.key === 'step.stall')).toBe(true);
    }
  });
  // Fix4 L-virtualization-04: the loop body and each break had no mark of their own.
  it('each stop reason highlights its own branch, and rounds highlight the loop body', () => {
    const stopMarks = (i: Partial<Input>) =>
      simulate({ ...base, ...i }).find((s) => s.state.phase === 'stop')!.marks;
    expect(stopMarks({})).toEqual(['thr-break', 'stop']);
    expect(stopMarks({ dirtyMBps: 1200 })).toEqual(['stall-break', 'stop']);
    expect(stopMarks({ dirtyMBps: 900 })).toEqual(['limit', 'stop']);
    expect(code.marks['round']).toHaveLength(3);
    expect(code.marks['stop']).toHaveLength(2);
  });
});

describe('Fix16 M-U26-03, L-U26-06/07, S-U26-V-01', () => {
  const typical = PRESETS.find((p) => p.id === 'typical')!.input;
  const busy = PRESETS.find((p) => p.id === 'busy')!.input;
  const run = (i: Partial<Input>) => simulate({ ...typical, ...i });
  const say = (step: ReturnType<typeof run>[number], locale: 'en' | 'zh-TW') =>
    translate(strings[locale], step.narration.key, step.narration.params);

  it('the round limit states how much each round shrank, and "heavy" only for a heavy run', () => {
    // 4096 → 3686 MB (1 round, 1.9 ×) and 4096 → 819 → 164 MB (2 rounds, 1.2 ×)
    for (const [maxRounds, dirtyMBps] of [
      [1, 900],
      [2, 200],
    ] as const) {
      const t = run({ dirtyMBps, maxRounds });
      const stop = t.find((s) => s.narration.key === 'step.limit')!;
      for (const l of ['en', 'zh-TW'] as const) {
        expect(say(stop, l)).not.toMatch(/slowly|很慢/);
        if (maxRounds === 2) expect(say(stop, l)).toContain('20 %');
      }
      const end = t.at(-1)!;
      expect(end.narration.key).toBe('step.resultLimitLight');
      expect(Number(end.narration.params?.ratio)).toBeLessThan(HEAVY_RATIO);
    }
    const heavy = simulate(busy).at(-1)!;
    expect(heavy.narration.key).toBe('step.resultLimit');
    expect(Number(heavy.narration.params?.ratio)).toBeGreaterThanOrEqual(HEAVY_RATIO);
  });

  it('stop-and-copy downtime includes the switch-over, in narration and Stage alike', () => {
    expect(stopcopyMs({ ...typical, memoryMB: 256, bandwidthMBps: 10000 })).toBeCloseTo(
      25.6 + SWITCH_MS,
    );
    const end = run({ memoryMB: 256, bandwidthMBps: 10000, dirtyMBps: 0 }).at(-1)!;
    expect(end.narration.params?.stopcopy).toBe(0.06);
    expect(Number(end.narration.params?.stopcopy) * 1000).toBeGreaterThan(
      Number(end.narration.params?.ms),
    );
  });

  it('a throttled dirty rate keeps one decimal; tiny rounds never read 0 s', () => {
    expect(run({ dirtyMBps: 1, throttlePct: 90 })[0]!.narration.params?.dirty).toBe(0.1);
    const fast = run({ bandwidthMBps: 10000, dirtyMBps: 2000, thresholdMB: 1 });
    for (const s of fast.filter((x) => x.narration.key.startsWith('step.round')))
      expect(Number(s.narration.params?.secs)).toBeGreaterThan(0);
  });
});
