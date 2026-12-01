import quiz from './quiz';
import { strings } from './strings';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { MAX_FLIPS, crcBits } from './engine';

describe('error-detection lesson text', () => {
  it('Fix5: expand ECC', () => {
    expect(content_en).toContain('error-correcting code');
  });

  it('Fix5: the syndrome sums the positions of the failed checks', () => {
    expect(content_zh).toContain('同位元位置（1、2、4）相加');
    expect(content_zh).not.toContain('失敗的檢查加起來');
  });

  it('Fix6: zh-TW conventions call the 3/4 bits the remainder, not the generator', () => {
    expect(crcBits('1011')).toBe(3);
    expect(crcBits('10011')).toBe(4);
    expect(conventionsZh).toContain(
      '3 位元（生成多項式 `1011`）或 4 位元（生成多項式 `10011`）的餘數',
    );
    expect(conventionsZh).not.toContain('4 位元（`10011`）生成多項式');
  });
  it('Fix8: the SEC-DED uncorrectable verdict does not call every even error a double error', () => {
    expect(MAX_FLIPS).toBe(4);
    expect(strings.en['verdict.uncorrectable']).toContain('(2 or 4)');
    expect(strings.en['verdict.uncorrectable']).not.toContain('double error');
    expect(strings['zh-TW']['verdict.uncorrectable']).not.toContain('雙位元錯誤');
  });

  it('Fix10 L-error-detection-01: the lesson matches the 2-or-4 verdict and names 3- and 4-bit failures', () => {
    expect(content_en).not.toContain('fine, two bits flipped');
    expect(content_en).toContain('an even number of bits (two, or four) flipped');
    expect(content_en).toContain('four flips can also go unnoticed');
    expect(content_zh).not.toContain('就是有兩個位元翻轉');
    expect(content_zh).toContain('偶數個位元（2 或 4 個）翻轉');
    expect(content_zh).toContain('翻 4 個也可能完全偵測不到');
  });

  it('Fix13 U09 question 1: systems use a CRC only to detect (a CRC can correct in principle)', () => {
    const en = quiz.map((q) => q.explanation.en).join('\n');
    const zh = quiz.map((q) => q.explanation['zh-TW']).join('\n');
    expect(en).not.toContain('It detects but does not correct');
    expect(en).toContain('use it only to detect: a failing block');
    expect(zh).not.toContain('它只偵測、不更正');
    expect(zh).toContain('只拿它來偵測：出錯的區塊');
  });
  it('Fix14 L-error-detection-01: CRC is almost always detect-only (ATM corrects single-bit header errors)', () => {
    const q = quiz.find((x) => x.prompt.en.includes('prefer a CRC'))!;
    expect(q.explanation.en).not.toContain('Systems use it only to detect');
    expect(q.explanation.en).toContain('almost always use it only to detect');
    expect(q.explanation.en).toContain(
      'ATM (Asynchronous Transfer Mode), which corrects single-bit errors',
    );
    expect(q.explanation['zh-TW']).toContain('儲存與網路系統幾乎都只拿它來偵測');
    // the distractor must be plainly wrong: no CRC corrects every burst
    expect(q.kind === 'choice' && q.options[0]!.en).toContain('correct any burst of errors');
  });
});
