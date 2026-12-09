import { describe, expect, it } from 'vitest';
import { code } from './code';
import { activeMarks, compute, LIMITS } from './engine';
import { PRESETS } from './presets';

describe('burst-prediction engine', () => {
  it('matches the CONTENT_REVIEW.md §2 benchmark (first preset) exactly', () => {
    const input = { alpha: 0.5, tau0: 12, bursts: [4, 6, 3, 5, 15, 16, 15] };
    expect(PRESETS[0]!.input).toEqual(input);
    const res = compute(input);
    // also quoted in content.mdx and the quiz
    expect(res.taus).toEqual([12, 8, 7, 5, 5, 10, 13, 14]);
    expect(res.nextForecast).toBe(14);
  });

  it('freezes tau when alpha = 0 and tracks last burst when alpha = 1', () => {
    const frozen = compute({ alpha: 0, tau0: 10, bursts: [6, 4, 13] });
    expect(frozen.taus).toEqual([10, 10, 10, 10]);
    expect(frozen.halfLife).toBe(Infinity);

    const latest = compute({ alpha: 1, tau0: 10, bursts: [6, 4, 13] });
    expect(latest.taus).toEqual([10, 6, 4, 13]);
    expect(latest.halfLife).toBe(0);
  });

  it('expands weights summing to 1 and reproducing nextForecast', () => {
    for (const p of PRESETS) {
      const res = compute(p.input);
      const totalWeight = res.weights.reduce((s, w) => s + w.weight, 0);
      const reconstructed = res.weights.reduce((s, w) => s + w.contribution, 0);
      expect(totalWeight).toBeCloseTo(1, 9);
      expect(reconstructed).toBeCloseTo(res.nextForecast, 9);
    }
  });

  it('clamps out-of-range inputs and emits valid code marks', () => {
    const worst = compute({
      alpha: 2,
      tau0: -10,
      bursts: Array(LIMITS.maxBursts + 5).fill(999),
    });
    expect(worst.alpha).toBe(1);
    expect(worst.tau0).toBe(LIMITS.tau0[0]);
    expect(worst.bursts).toHaveLength(LIMITS.maxBursts);
    expect(worst.bursts.every((b) => b === LIMITS.burst[1])).toBe(true);

    for (const a of [0, 0.5, 1]) {
      for (const m of activeMarks(a)) {
        expect(code.marks[m]?.length ?? 0, `unknown mark ${m}`).toBeGreaterThan(0);
      }
    }
  });

  it('Fix16 L-U07-09: alpha is used as shown (4 decimals), so marks, half-life and products agree', () => {
    const tiny = compute({ alpha: 0.00001, tau0: 4, bursts: [12, 6, 3] });
    expect(tiny.alpha).toBe(0);
    expect(activeMarks(tiny.alpha)).toContain('alpha-zero');
    expect(tiny.halfLife).toBe(Infinity);
    const odd = compute({ alpha: 0.12345, tau0: 4, bursts: [7, 6, 3] });
    expect(odd.alpha).toBe(0.1235);
    expect(Number((odd.alpha * 7).toFixed(4))).toBe(Number((0.1235 * 7).toFixed(4)));
  });
});
