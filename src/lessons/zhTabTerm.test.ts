import { describe, expect, it } from 'vitest';

/** zh-TW lesson text: a UI tab is 頁籤; 分頁 means a memory page (CONTENT_GUIDE §2). */
const sources = import.meta.glob<string>(
  ['./*/*/*.zh-TW.mdx', './*/*/quiz.ts', './_templates/*/*.zh-TW.mdx'],
  { query: '?raw', import: 'default', eager: true },
);

describe('zh-TW calls a UI tab 頁籤', () => {
  it.each(Object.keys(sources))('%s does not call a tab 分頁', (path) => {
    expect(sources[path] ?? '').not.toMatch(/」分頁|探索器中的分頁|比較分頁|NUMA 分頁/);
  });
});
