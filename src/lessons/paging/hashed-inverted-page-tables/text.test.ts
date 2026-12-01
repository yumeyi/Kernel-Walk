import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('hashed-inverted-page-tables lesson text', () => {
  it('Fix8: a failed lookup is shown as a page fault, as in the rest of the chapter', () => {
    expect(strings['zh-TW']['res.fault']).toContain('→ page fault（');
    expect(strings['zh-TW']['res.fault']).not.toContain('→ 錯誤');
  });
});
