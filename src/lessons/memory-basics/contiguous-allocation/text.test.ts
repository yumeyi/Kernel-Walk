import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('contiguous-allocation lesson text', () => {
  it('Fix7: the table lists four policies, so the prose does not say “of the three”', () => {
    expect(content_en).not.toContain('of the three');
    expect(content_zh).not.toContain('三者中');
  });

  it('Fix10 X2 L-gap-03: On real systems explains user-level malloc internals', () => {
    for (const s of [
      'header that records its size',
      '**splits**',
      '**coalesces**',
      '**size class**',
      '**arenas**',
      'returns it to the kernel only in some cases',
    ])
      expect(content_en).toContain(s);
    for (const s of [
      '標頭（header）',
      '**分割**（split）',
      '**合併**（coalesce）',
      '**大小類別**（size class）',
      '**arena**（配置區）',
      '才把它還給核心',
    ])
      expect(content_zh).toContain(s);
  });

  it('Fix13 L-contiguous-allocation-01: one third assumes holes as large as blocks', () => {
    expect(content_en).toContain(
      'if holes are on average as large as blocks, that is about one third',
    );
    expect(content_zh).toContain('若空洞平均和區塊一樣大，就約占記憶體的三分之一');
    expect(strings.en.fifty).toContain('if holes are on average as large as blocks');
    expect(strings.en.fifty).not.toContain('is lost');
    expect(strings['zh-TW'].fifty).toContain('若空洞平均和區塊一樣大');
  });
});
