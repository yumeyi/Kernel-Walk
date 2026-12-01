import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { strings } from './strings';

describe('message-passing lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('衝區」，看第三次 send 阻塞（block），直到某個 ');
    expect(content_zh).not.toContain('衝區」，看第三次 send 阻塞（blocking），直到某個 ');
  });

  it('Fix7: the design-choices panel says a rendezvous also needs zero capacity', () => {
    expect(strings.en['cmp.sync.d']).toContain('Both blocking with zero capacity = rendezvous');
    expect(strings['zh-TW']['cmp.sync.d']).toContain('兩者都阻塞且容量為 0 = 會合');
  });

  it('Fix13 L-message-passing-01: unbounded mailboxes exist (Erlang), so not every system bounds them', () => {
    expect(content_en).toContain(
      'so most real systems bound it (Erlang mailboxes are a notable unbounded exception)',
    );
    expect(content_zh).toContain('所以多數實際系統會設上限（Erlang 的信箱是少見的無上限例子）');
    expect(content_en).not.toContain('real systems always bound it');
    expect(content_zh).not.toContain('一定會設上限');
  });
});
