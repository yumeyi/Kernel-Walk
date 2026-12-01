import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { strings } from './strings';

describe('logical-clocks lesson text', () => {
  it('Fix5: a short vector-clock comparison example', () => {
    expect(content_en).toContain('(2, 0) and (1, 2) are concurrent');
  });

  it('Fix10 L-logical-clocks-01: the general converse uses x and y, not the on-screen events a and b', () => {
    for (const k of ['step.summary', 'step.summaryNone'] as const) {
      expect(strings.en[k]).toContain('L(x) < L(y) does not mean that x happened before y');
      expect(strings['zh-TW'][k]).toContain('L(x) < L(y) 不代表 x 先於 y 發生');
      expect(strings.en[k] + strings['zh-TW'][k]).not.toContain('L(a) < L(b)');
    }
  });
});
