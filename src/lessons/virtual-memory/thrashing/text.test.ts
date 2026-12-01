import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import quiz from './quiz';

describe('thrashing lesson text', () => {
  it('Fix10: Q2 says D ≤ m fits, so 15 frames are enough (not “16 or more”)', () => {
    const q = quiz.find((x) => x.kind === 'number' && x.answer === 15)!;
    expect(q.explanation.en).toContain('with 15 or more (D ≤ m) everything fits');
    expect(q.explanation['zh-TW']).toContain('有 15 個以上（D ≤ m）就都放得下');
    expect(q.explanation.en).not.toContain('16 or more');
  });

  it('Fix7: expand PSI', () => {
    expect(fix7_content_en_mdx).toContain('**PSI** (pressure stall information)');
    expect(fix7_content_zh_TW_mdx).toContain('**PSI**（pressure stall information）');
  });
  it('Fix8: expand WSS', () => {
    expect(fix8_content_en).toContain('and its size is the working-set size (WSS).');
    expect(fix8_content_zh).toContain('它的大小稱為工作集大小（working-set size，WSS）。');
  });
});
