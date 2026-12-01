import content_en_fix13 from './content.en.mdx?raw';
import content_zh_fix13 from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('journaling lesson text', () => {
  it('Fix7: the comparison table does not promise all-or-nothing file data in every mode', () => {
    expect(strings.en['cmp.guarantee.j']).toContain('each metadata update is all-or-nothing');
    expect(strings['zh-TW']['cmp.guarantee.j']).toContain('每次 metadata 更新都是全有或全無');
  });

  it('Fix13 L-journaling-01: ext4 data=journal is deprecated since Linux 7.3', () => {
    expect(content_en_fix13).toContain(
      'is deprecated since Linux 7.3 and is scheduled for removal in January 2028',
    );
    expect(content_zh_fix13).toContain('自 Linux 7.3 起已標為棄用，預計 2028 年 1 月移除');
    expect(strings.en['init.journal']).toContain('(now deprecated) data=journal');
    expect(strings['zh-TW']['init.journal']).toContain('data=journal（已棄用）');
  });
});
