import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz';
import { nonblockingCode } from './code';

describe('io-interface lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('（cache miss）仍會阻塞（block）——這也是儲');
    expect(content_zh).not.toContain('（cache miss）仍會阻塞（blocking）——這也是儲');
  });

  it('Fix13 L-io-interface-01: F_SETFL keeps the other status flags; a real error ends the loop', () => {
    const src = nonblockingCode.code;
    expect(src).toContain('fcntl(fd, F_SETFL, fcntl(fd, F_GETFL) | O_NONBLOCK);');
    expect(src).not.toContain('fcntl(fd, F_SETFL, O_NONBLOCK);');
    expect(src).toMatch(/} else \{\n\s+break;\s+\/\* real error/);
  });

  it('Fix13 M-io-interface-01: the conventions say the times are illustrative', () => {
    expect(conventions_en).toContain(
      'a real system call costs a few hundred nanoseconds and copying a 4 KiB buffer about a microsecond',
    );
    expect(conventions_zh).toContain('真實的系統呼叫約數百奈秒，複製 4 KiB 緩衝區約一微秒');
  });

  it('Fix13 U09 question 3: character devices are usually, not always, unseekable', () => {
    expect(content_en).toContain('Sequential byte stream (usually not seekable)');
    expect(content_zh).toContain('循序位元組串流（通常不可隨機定位）');
    expect(quiz.map((q) => q.explanation.en).join('\n')).toContain(
      'Character devices usually deliver unseekable byte streams',
    );
    expect(quiz.map((q) => q.explanation['zh-TW']).join('\n')).toContain(
      '字元裝置（character device）通常提供不可隨機定位',
    );
  });
});
