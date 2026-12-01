import { describe, expect, it } from 'vitest';
import { translate } from '@/i18n/locales';
import { ALGORITHMS, inclusionTrace, run } from './engine';
import { strings } from './strings';

describe('beladys-anomaly lesson text', () => {
  it('Fix9: with 1 frame no English text says “1 frames”', () => {
    expect(translate(strings.en, 'inc.small', { n: 1 })).toBe('1 frame');
    for (const algo of ALGORITHMS)
      for (const s of inclusionTrace(algo, [1, 2, 1, 3, 1, 2, 3, 4, 1, 2], 1)) {
        const text = translate(strings.en, s.narration.key, s.narration.params);
        expect(text, `${algo}:${s.narration.key}`).not.toMatch(/\b1 frames\b/);
      }
  });
  it('Fix14 M-beladys-anomaly-01: one extra fault is not called the anomaly itself', () => {
    const all = JSON.stringify(strings);
    expect(all).not.toMatch(
      /anomaly consists of|anomaly happens right here|異常的本體|異常就發生在這一步|Belady fault|異常 page fault/,
    );
    expect(strings.en['step.bigFault']).toContain(
      'only if these extra faults outnumber the faults the larger memory saves',
    );
    expect(strings['zh-TW']['step.bigFault']).toContain('才構成 Belady 異常（請比較累計次數）');
    expect(strings.en['mark.bigFault']).toBe('Extra fault (larger memory)');
    expect(strings['zh-TW']['mark.bigFault']).toBe('較大記憶體多出的錯誤');
    // a string with an extra-fault step but no anomaly: 2 frames fault 8 times, 3 frames 5 times
    const pages = [4, 4, 1, 2, 4, 0, 0, 4, 4, 2, 4, 2, 2, 2, 2, 0, 0, 0, 0, 0];
    const t = inclusionTrace('fifo', pages, 2);
    expect(t.some((s) => s.narration.key.startsWith('step.bigFault'))).toBe(true);
    expect(run('fifo', pages, 3).faults).toBeLessThan(run('fifo', pages, 2).faults);
  });
});
