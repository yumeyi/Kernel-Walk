import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';
import { strings } from './strings';

describe('consistency-semantics lesson text', () => {
  it('Fix13 S-consistency-semantics-01: AFS session semantics apply between client machines', () => {
    expect(content_en).toContain(
      'On one AFS client machine, local processes see each other’s writes at once',
    );
    expect(content_zh).toContain('在同一台 AFS 用戶端機器上，本機行程會立刻看到彼此的寫入');
  });

  it('Fix14 L-consistency-semantics-01: the superseded version is unreachable only through the name', () => {
    expect(strings.en['write.immutableLost']).toContain('no longer reachable through the name');
    expect(strings.en['write.immutableLost']).toContain('the old version still exists');
    expect(strings['zh-TW']['write.immutableLost']).toContain('再也無法經由這個名稱到達');
    expect(strings['zh-TW']['write.immutableLost']).not.toContain('再也到不了');
  });

  it('Fix14 S-consistency-semantics-02: Q3 no longer offers "impossible" as a distractor', () => {
    const q = quiz.find((x) => x.prompt.en.includes('immutable shared files'));
    expect(q).toBeDefined();
    const opts = q!.kind === 'choice' ? q!.options : [];
    expect(opts.map((o) => o.en)).not.toContain('It is impossible');
    expect(opts.map((o) => o['zh-TW'])).toContain('等所有讀者都關閉後，再直接覆寫目前的版本');
  });
});
