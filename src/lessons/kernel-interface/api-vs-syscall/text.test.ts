import { describe, expect, it } from 'vitest';
import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { FUNCS } from './engine';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';

describe('api-vs-syscall lesson text', () => {
  it('Fix5: spacing around English terms in conventions', () => {
    expect(conventions_zh).toContain('或 page fault');
    expect(conventions_zh).not.toContain('或page fault');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });
  it('Fix8: printf to a file makes no write() but one newfstatat, as Try this says', () => {
    const f = FUNCS.find((x) => x.id === 'printf-file')!;
    expect(f.syscalls.some((c) => c.startsWith('write('))).toBe(false);
    expect(f.syscalls.some((c) => c.startsWith('newfstatat('))).toBe(true);
    expect(fix8_content_en).toContain('no `write` until the buffer is flushed');
    expect(fix8_content_zh).toContain('之前沒有任何 `write`');
    expect(fix8_content_zh).not.toContain('什麼都沒有');
  });
  it('Fix10 L-api-vs-syscall-01: en and zh conventions state the same model limits', () => {
    expect(conventionsEnFix6).toContain('omit blocking I/O waits and page-fault time');
    expect(conventionsZhFix6).toContain('page fault（分頁錯誤）等待時間');
    expect(conventionsZhFix6).not.toContain('旨在凸顯');
    expect(conventionsZhFix6).toContain('stdio 緩衝與配置器狀態');
  });

  it('Fix13 L-api-vs-syscall-01: the mmap threshold is dynamic', () => {
    expect(fix8_content_en).toContain(
      'The threshold is dynamic: after such a block is freed, glibc raises it',
    );
    expect(fix8_content_zh).toContain('這個門檻是動態的：釋放這樣的區塊後，glibc 會把門檻提高');
    expect(fix8_content_en).toContain('at least until glibc raises the threshold');
    expect(fix8_content_zh).toContain('至少在 glibc 提高門檻之前');
  });
});
