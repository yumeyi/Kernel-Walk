import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('quantum-tradeoff lesson text', () => {
  it('Fix8: context switches are in the lower chart, response time in the upper one', () => {
    expect(content_en).toContain('in the lower one, context switches fall');
    expect(content_zh).toContain('下圖中，context switch 次數');
    expect(content_en).not.toContain('Notice the upper chart above');
  });
  it('Fix8: zh names the CFS range 2.6.23–6.5 like en', () => {
    expect(content_en).toContain(
      'CFS (Completely Fair Scheduler, 2.6.23–6.5) and EEVDF (Earliest Eligible Virtual Deadline First, since 6.6)',
    );
    expect(content_zh).toContain(
      '完全公平排程器，2.6.23–6.5）與 EEVDF（Earliest Eligible Virtual Deadline First，最早合格虛擬截止時間優先，自 6.6 起）',
    );
  });
});
