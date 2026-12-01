import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { parseRefs, simulate } from './engine';
import quiz from './quiz?raw';

describe('page-buffering lesson text', () => {
  it('Fix10: the zh zero-fill distractor does not add the right answer’s “no disk read”', () => {
    expect(quiz).toContain("'zh-TW': '對從未載入過、必須先填零的 page 所發生的 page fault',");
  });

  it('Fix7: conventions give the LRU order among prefetched pages', () => {
    expect(conventions_en).toContain('*p*+1 is newer than *p*+2');
    expect(conventions_zh).toContain('*p*+1 比 *p*+2 新');
  });
});

describe('page-buffering prefetch order (Fix7)', () => {
  it('the furthest prefetched page is evicted first, as the conventions say', () => {
    const t = simulate({
      mode: 'plain',
      frames: 3,
      pool: 0,
      prefetch: 2,
      refs: parseRefs('1 5'),
    });
    const pages = (s: (typeof t)[number]) =>
      s.state.frames.flatMap((f) => (f.state === 'resident' ? [f.page] : []));
    const afterFirst = t.find((s) => pages(s).length === 3)!;
    expect(pages(afterFirst).sort()).toEqual([1, 2, 3]);
    expect(pages(t.at(-1)!).sort()).toEqual([1, 2, 5]);
  });
  it('Fix8/Fix10: expand VMA, outside any other parenthesis', () => {
    expect(fix8_content_en).toContain('can instead use read-ahead per VMA (virtual memory area).');
    expect(fix8_content_zh).toContain(
      '也可以改用每個 VMA（virtual memory area，虛擬記憶體區域）的預讀。',
    );
  });
});
