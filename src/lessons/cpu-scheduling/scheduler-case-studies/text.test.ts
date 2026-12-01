import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';
import { WIN32_BASE } from './model';

describe('scheduler-case-studies lesson text', () => {
  it('Fix5: the priority ranges run in opposite directions', () => {
    expect(content_en).toContain('opposite directions');
  });
  it('Fix9: interrupt threads (160–169) are not counted as one of the six classes', () => {
    expect(strings.en['cmp.levels.s']).toContain('0–159 for 6 classes');
    expect(strings['zh-TW']['cmp.levels.s']).toContain('0–159 分給 6 個排程類別');
    for (const text of [content_en, content_zh]) {
      expect(text).not.toContain('`INTR`');
      expect(text).toContain('`0–159`');
    }
  });

  it('Fix11 L: the prose states the IDLE / TIME_CRITICAL exceptions the model uses', () => {
    const b = WIN32_BASE;
    for (const cls of ['idle', 'below-normal', 'normal', 'above-normal', 'high'] as const) {
      expect(b[cls].idle).toBe(1);
      expect(b[cls]['time-critical']).toBe(15);
    }
    expect([b.realtime.normal, b.realtime.idle, b.realtime['time-critical']]).toEqual([24, 16, 31]);
    expect(content_en).toContain('`IDLE` sets it to `1` and `TIME_CRITICAL` to `15`');
    expect(content_en).toContain(
      'the class base is `24`, and the same two levels give `16` and `31`',
    );
    expect(content_zh).toContain('`IDLE` 設為 `1`，`TIME_CRITICAL` 設為 `15`');
    expect(content_zh).toContain('類別基準是 `24`，這兩個等級則分別得到 `16` 與 `31`');
  });

  it('Fix13 U04-3: the zero-page thread is not claimed to be a single thread', () => {
    expect(content_en).not.toContain('a single background kernel thread');
    expect(content_en).toContain('a background kernel thread that zeroes freed memory pages');
    expect(content_zh).not.toMatch(/單一[^\n]*清零|清零[^\n]*單一/);
  });
});
