import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('scheduling-evaluation lesson text', () => {
  it('Fix7: W_sys is always the average time in the system, never “response time”', () => {
    for (const k of ['out.wSys', 'formula.mm1', 'chart.title'] as const) {
      expect(strings.en[k]).not.toContain('response time');
      expect(strings['zh-TW'][k]).toContain('平均停留時間');
    }
  });
});
