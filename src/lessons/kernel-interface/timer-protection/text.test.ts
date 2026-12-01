import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('timer-protection lesson text', () => {
  it('Fix10 L-gap-05: one hardware timer is programmed for the earliest of many software timers', () => {
    expect(content_en).toContain('That does not mean one hardware timer per alarm.');
    expect(content_en).toContain('at the earliest expiry');
    expect(content_zh).toContain('這並不代表每個鬧鐘都有一個硬體計時器。');
    expect(content_zh).toContain('只在最早到期的時間觸發一次');
    // tickless is explained through the same mechanism
    expect(content_en).toContain('tickless relies on the one-timer-for-many scheme');
    expect(content_zh).toContain('「無 tick」正是靠上面這種');
  });
});
