import { describe, expect, it } from 'vitest';
import modelSrc from './model?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('swap-space lesson text', () => {
  it('Fix5: rarely page means rarely do paging', () => {
    expect(content_zh).toContain('很少發生 paging');
    expect(content_zh).not.toContain('很少需要 page');
  });

  it('Fix6: “rarely page” is 很少發生 paging, not 很少需要 page', () => {
    expect(modelSrc).toContain('很少發生 paging 的機器');
    expect(modelSrc).not.toContain('很少需要 page');
  });
  it('Fix14 L-swap-space-01: swap_map is named with its last version (removed in Linux 7.1)', () => {
    expect(modelSrc).not.toContain('Linux’s swap_map is an array');
    expect(modelSrc).toContain('Through Linux 7.0 this was swap_map');
    expect(modelSrc).toContain('7.1 起計數改存在每個叢集的 swap table 條目中');
    expect(strings.en['version.map']).toContain('swap_map (through 7.0)');
    expect(strings['zh-TW']['version.map']).toContain('Linux 7.0 以前的 swap_map');
  });
});
