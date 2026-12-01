import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';

describe('multicore-programming lesson text', () => {
  it('Fix5: 執行緒 glosses thread, not multithreading', () => {
    expect(quiz).toContain('執行緒（thread）並行');
    expect(quiz).not.toContain('執行緒（multithreading）');
  });

  it('Fix6: derive the cores-for-90% formula and say it is rounded up', () => {
    expect(content_en).toContain('solves 1 / (S + (1 − S) / N) = 0.9 / S for N');
    expect(content_en).toContain('rounded up to a whole core');
    expect(content_zh).toContain('再無條件進位成整數個 CPU 核心');
  });
});
