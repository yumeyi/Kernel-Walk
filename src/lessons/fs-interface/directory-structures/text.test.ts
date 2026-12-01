import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';

describe('directory-structures lesson text', () => {
  it('Fix10 L-x3-02: hard links to directories are not “never”: `.` and `..` are kernel-made ones', () => {
    expect(content_en).not.toContain('never to directories');
    expect(content_en).toContain('apart from the `.` and `..` entries the kernel maintains');
    expect(content_zh).not.toContain('絕不對目錄');
    expect(content_zh).toContain('核心自己維護的 `.` 與 `..` 除外');
    const text = quiz.map((q) => `${q.explanation.en}\n${q.explanation['zh-TW']}`).join('\n');
    expect(text).not.toContain('UNIX forbids hard links');
    expect(text).not.toContain('UNIX 禁止');
    expect(text).toContain('Linux and most UNIX systems do not let users create hard links');
  });

  it('Fix13 L-links-01: the link-count convention compares with ext4, not all of UNIX', () => {
    expect(conventions_en).toContain('where ext4 shows 3');
    expect(conventions_en).not.toContain('where UNIX shows 3');
    expect(conventions_zh).toContain('在 ext4 上則是 3');
    expect(conventions_zh).not.toContain('在 UNIX 上則是 3');
  });
});
