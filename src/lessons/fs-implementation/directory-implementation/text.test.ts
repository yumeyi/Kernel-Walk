import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('directory-implementation lesson text', () => {
  it('Fix8: zh says 二分搜尋, not 二元搜尋', () => {
    expect(JSON.stringify(strings['zh-TW'])).not.toContain('二元搜尋');
    expect(JSON.stringify(strings['zh-TW'])).toContain('二分搜尋');
  });
});
