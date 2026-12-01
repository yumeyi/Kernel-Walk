import { describe, expect, it } from 'vitest';
import quiz from './quiz?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('bankers-algorithm lesson text', () => {
  it('Fix5: the safety check is polynomial, not exponential', () => {
    expect(quiz).toContain('O(m · n²)');
  });

  it('Fix13 U06-1: a safe state makes deadlock avoidable, not impossible (matches the glossary)', () => {
    expect(content_en).not.toContain('deadlock is impossible');
    expect(content_en).toContain(
      'deadlock can always be avoided: the OS can still let everyone finish, as long as everyone obeys their declared maximum and it keeps granting only requests that leave the state safe.',
    );
    expect(content_zh).not.toContain('就不可能發生死結');
    expect(content_zh).toContain('而且作業系統之後只核准仍保持安全的請求，就能讓所有行程完成。');
  });

  it('Fix14 U06 question 2: where avoidance is used is a hedge, not an unsourced claim', () => {
    expect(content_en).not.toContain('resource schedulers for workflows');
    expect(content_en).toContain(
      'Avoidance fits only where the demand really is known in advance, for example in some real-time or embedded designs.',
    );
    expect(content_zh).not.toContain('工作流程的資源排程器');
    expect(content_zh).toContain(
      '死結避免只適用於確實能事先知道需求的場合，例如某些即時或嵌入式設計。',
    );
  });
});
