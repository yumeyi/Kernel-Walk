import { describe, expect, it } from 'vitest';
import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { strings } from './strings';

describe('multiprocessor-architecture lesson text', () => {
  it('Fix5: another core is another CPU 核心', () => {
    expect(quiz).toContain('另一個 CPU 核心');
    expect(quiz).not.toContain('否則另一個核心');
  });

  it('Fix6: conventions count a read hit on S as 0 bus transactions, in both locales', () => {
    expect(conventionsEn).toContain('Read hits on a valid line (`Shared (S)`');
    expect(conventionsZh).toContain('讀取命中有效的 cache line（`Shared (S)`');
    expect(conventionsZh).not.toContain(
      '- 寫入 `Exclusive (E)` 或 `Modified (M)` 狀態的 cache line 屬於安靜命中',
    );
  });

  it('Fix6: zh-TW says cache line, not a bare 行', () => {
    expect(contentZh).not.toMatch(/一條行|的行時|M 行/);
    expect(quiz).not.toContain('不同的行上');
    expect(JSON.stringify(strings['zh-TW'])).not.toContain('這條行');
  });

  it('Fix7: a space separates cache line from the following Chinese word', () => {
    for (const v of Object.values(strings['zh-TW']))
      expect(v).not.toMatch(/cache line[\u4e00-\u9fff]/);
  });
});
