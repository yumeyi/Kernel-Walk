import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz';
import { strings } from './strings';

describe('livelock lesson text', () => {
  it('Fix7: conventions say the repeat check applies to the deterministic back-offs only', () => {
    expect(conventions_en).toContain('with fixed or asymmetric back-off only');
    expect(conventions_zh).toContain('只限固定與不對稱退避');
  });

  it('Fix7: the asymmetry bullet names the back-off as the selector does', () => {
    expect(content_en).toContain(`*${strings.en['mode.asymmetric']}*`);
    expect(content_zh).toContain(`「${strings['zh-TW']['mode.asymmetric']}」`);
  });

  it('Fix13 L-livelock-01: the back-off quiz distractor has nothing to do with back-off', () => {
    const all = JSON.stringify(quiz);
    expect(all).toContain('Ethernet (CSMA/CD) and Wi-Fi after a collision');
    expect(all).not.toContain('SYN');
    expect(all).toContain('Round-robin scheduling with a fixed time quantum');
    expect(all).toContain('固定時間配額的循環排程');
  });

  it('Fix13 L-livelock-02: the asymmetric mode is different back-off times', () => {
    expect(strings.en['mode.asymmetric']).toBe('T1: 1 tick, T2: 2 ticks');
    const ex = quiz.map((x) => x.explanation);
    expect(
      ex.some((e) => e.en.includes('(the asymmetric mode uses different back-off times)')),
    ).toBe(true);
    expect(ex.some((e) => e['zh-TW'].includes('（不對稱模式用的是不同的退避時間）'))).toBe(true);
    expect(
      ex.some((e) => e.en.includes('fixed priorities or thread ids (the asymmetric mode)')),
    ).toBe(false);
  });

  it('Fix13 L-livelock-03: ww_mutex supports both Wound-Wait and Wait-Die', () => {
    expect(content_en).not.toContain('wound/wait protocol');
    expect(content_zh).not.toContain('wound/wait 協定');
    expect(content_en).toContain('the Wound-Wait or Wait-Die rule, chosen per lock class');
    expect(content_zh).toContain('依 lock class 選用 Wound-Wait 或 Wait-Die 規則');
  });
});
