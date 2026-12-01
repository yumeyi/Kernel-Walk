import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import quiz from './quiz';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';

describe('memory-mapped-files lesson text', () => {
  it('Fix10: SSD is spelled out at its first use', () => {
    expect(contentEn).toContain('an SSD (solid-state drive)');
    expect(contentZh).toContain('SSD（solid-state drive，固態硬碟）');
  });

  it('Fix10: a hardware dirty bit does not stop Linux from write-protecting shared file pages', () => {
    const en = quiz.map((q) => q.explanation.en).join('\n');
    const zh = quiz.map((q) => q.explanation['zh-TW']).join('\n');
    expect(en).not.toContain('the principle is the same');
    expect(zh).not.toContain('原理相同');
    expect(en).toContain(
      'Linux still uses write protection to track dirty pages of shared mappings of files that the kernel writes back',
    );
    expect(zh).toContain('的共享映射，仍用寫入保護來追蹤被修改的 page');
  });

  it('Fix13 L-memory-mapped-files-01: only MS_SYNC forces and waits; MS_ASYNC only schedules', () => {
    expect(contentEn).not.toContain('`msync()` forces it.');
    expect(contentEn).toContain('`msync()` with `MS_SYNC` forces it and waits');
    expect(contentEn).toContain(
      '`MS_ASYNC` only schedules the write (a no-op on Linux since 2.6.19)',
    );
    expect(contentZh).toContain('`msync()` 搭配 `MS_SYNC` 會強制立刻寫回並等待完成');
    expect(contentZh).toContain('`MS_ASYNC` 只排程寫回');
    expect(conventionsEn).toContain('behaves like `msync(…, MS_SYNC)`');
    expect(conventionsZh).toContain('相當於 `msync(…, MS_SYNC)`');
  });
  it('Fix14 D11 (U08 疑問 1): write-protect dirty tracking applies to files that are written back, not tmpfs', () => {
    const text = JSON.stringify(quiz);
    expect(text).not.toContain('dirty pages of shared file mappings.');
    expect(text).toContain('shared mappings of files that the kernel writes back, not tmpfs');
    expect(text).toContain('Linux 對需要寫回的檔案〔不含 tmpfs〕的共享映射');
  });
});
