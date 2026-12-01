import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('pthreads lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('&result)` 讓呼叫者阻塞（block）到 `tid');
    expect(content_zh).not.toContain('&result)` 讓呼叫者阻塞（blocking）到 `tid');
  });

  it('Fix14 L-pthreads-01: a data race is itself undefined behavior in C11', () => {
    expect(strings.en['bug.end']).toContain(
      'This is a data race, which C11 makes undefined behavior',
    );
    expect(strings.en['bug.end']).not.toContain('gone out of scope, undefined behavior');
    expect(strings['zh-TW']['bug.end']).toContain('在 C11 中本身就是未定義行為');
  });
});
