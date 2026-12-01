import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('syscall-parameters lesson text', () => {
  it('Fix5: expand ABI', () => {
    expect(content_en).toContain('application binary interface');
  });

  it('Fix6: say who could change the buffer after validation (another thread: TOCTOU)', () => {
    expect(content_en).toContain('another thread of the same process can still rewrite the buffer');
    expect(content_zh).toContain('同一行程的另一條執行緒仍可能在檢查與使用之間改寫緩衝區');
  });
  it('Fix8: the table with exit_group and wait4 says POSIX / Linux', () => {
    expect(content_en).toContain('| Typical POSIX / Linux calls |');
    expect(content_zh).toContain('| 典型的 POSIX／Linux 呼叫 |');
  });
});
