import { describe, expect, it } from 'vitest';
import quiz from './quiz';

describe('page-size lesson text', () => {
  it('Fix14 D11 (U07 疑問 1): the √(2se) optimum only happens to equal 4 KB; it is not why 4 KB is common', () => {
    const en = quiz.map((q) => q.explanation.en).join('\n');
    const zh = quiz.map((q) => q.explanation['zh-TW']).join('\n');
    expect(en).toContain('which happens to be the common 4 KB page size');
    expect(en).not.toMatch(/which is why 4 KB|one reason 4 KB/);
    expect(zh).toContain('剛好是常見的 4 KB page size');
    expect(zh).not.toContain('原因之一');
  });
});
