import fix7_content_en_mdx from './content.en.mdx?raw';
import fix7_content_zh_TW_mdx from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz';

describe('deadlock-prevention lesson text', () => {
  it('Fix7: expand RCU at its first use', () => {
    expect(fix7_content_en_mdx).toContain('read-copy-update (RCU)');
    expect(fix7_content_zh_TW_mdx).toContain('<Term id="rcu" first />');
  });

  it('Fix10 M-deadlock-conditions-01 (D1 a): conventions and Q4 note the textbooks’ classification', () => {
    expect(conventions_en).toContain('list the same protocol under *no preemption*');
    expect(conventions_zh).toContain('則把同一個協定歸在*不可搶占*');
    expect(quiz[3]!.explanation.en).toContain('file this protocol under no preemption instead');
    expect(quiz[3]!.explanation['zh-TW']).toContain('歸在不可搶占');
  });
});
