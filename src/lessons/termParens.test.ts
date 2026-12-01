import { describe, expect, it } from 'vitest';

const mdx = import.meta.glob<string>(['./*/*/*.zh-TW.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/**
 * Fix6: `<Term first />` already renders「術語（English）」; a second pair right after it reads
 * 「術語（English）（說明）」. Put an abbreviation in `also`, and rewrite other notes as a clause.
 */
describe('zh-TW first-use glosses', () => {
  it.each(Object.keys(mdx))('%s has no second parentheses right after <Term first />', (path) => {
    expect(mdx[path]).not.toMatch(/<Term id="[^"]+"[^/]*\bfirst\b[^/]*\/>(<\/strong>|\*\*)?（/);
  });
});
