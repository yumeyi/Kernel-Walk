import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import { code } from './code';
import quiz from './quiz';

describe('fs-performance lesson text', () => {
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix10 L-fs-performance-01: code.ts caps read-ahead at cache − 1 and stops at end of file, as the engine does (min(read-ahead, cache − 1), lastBlock)', () => {
    expect(code.code).toContain('k <= ra_window && k < cache_size');
    expect(code.code).toContain('if (block + k > f->last_block) break;');
  });
  it('Fix10 L-fs-performance-02: the kernel prefetches when access looks sequential, not after detecting a pattern', () => {
    const text = quiz.map((q) => `${q.explanation.en}\n${q.explanation['zh-TW']}`).join('\n');
    expect(text).not.toContain('only prefetches after it detects');
    expect(text).toContain('a read from the start of the file');
    expect(text).toContain('例如從檔案開頭讀起');
  });

  it('Fix11 Gap: O_DIRECT alignment, double caching, and durability', () => {
    expect(content_en).toContain('or the call fails with `EINVAL`');
    expect(content_en).toContain('(double caching)');
    expect(content_en).toContain('Direct I/O is not the same as durable I/O');
    expect(content_zh).toContain('否則呼叫會以 `EINVAL` 失敗');
    expect(content_zh).toContain('雙重快取，double caching');
    expect(content_zh).toContain('直接 I/O 也不等於持久化');
  });

  it('Fix13 U11 Q1: Linux does not detect read-ahead thrashing; an evicted page restarts the window', () => {
    expect(conventionsEnFix6).not.toContain('Real kernels detect it');
    expect(conventionsEnFix6).toContain(
      'restarts the file’s read-ahead window at its initial size',
    );
    expect(conventionsZhFix6).not.toContain('實際的核心會偵測這種情況');
    expect(conventionsZhFix6).toContain('該檔案的預讀視窗會從初始大小重新開始');
  });

  it('Fix14 L-fs-performance-01/02: free-behind order is stated; O_DIRECT may fall back', () => {
    expect(conventionsEnFix6).toContain('before the new block or the prefetched ones take a slot');
    expect(conventionsZhFix6).toContain(
      '會在新區塊或預讀區塊佔用空間之前，先釋放剛讀完的乾淨前一區塊',
    );
    expect(content_en).toContain('(some file systems instead fall back to buffered I/O)');
    expect(content_zh).toContain('（有些檔案系統則改用一般的緩衝 I/O）');
  });
});
