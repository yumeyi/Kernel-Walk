import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { strings } from './strings';
import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { PRESETS } from './presets';

describe('protection-domains lesson text', () => {
  it('Fix6: the system-call gate is 系統呼叫 gate, not 系統 call gate', () => {
    const zh = [contentZh, ...PRESETS.map((p) => p.label['zh-TW'])].join('\n');
    expect(zh).not.toContain('系統 call gate');
    expect(zh).toContain('系統呼叫 gate');
  });

  it('Fix7: conventions describe the ring and owner rules in words, not code expressions', () => {
    for (const text of [conventions_en, conventions_zh])
      expect(text).not.toMatch(/targetRing|cur\.ring|euid ===/);
  });

  it('Fix7: an outward call is refused because the target is less privileged (same ring is allowed)', () => {
    expect(strings.en['step.outward']).toContain('which is less privileged than ring {from}');
    expect(strings['zh-TW']['step.outward']).toContain('它的特權低於 ring {from}');
  });

  it('Fix10 U12-3: #PF and #GP have different handlers but both end with SIGSEGV', () => {
    expect(contentEn).not.toContain('handles the same way');
    expect(contentEn).toContain('both end with `SIGSEGV`');
    expect(contentZh).not.toContain('處理方式相同');
    expect(contentZh).toContain('結果都是收到 `SIGSEGV`');
  });

  it('Fix10 U12-4: ring 0 touches user data through copy_from_user(); SMAP faults a direct access', () => {
    expect(contentEn).toContain('allowed (through `copy_from_user()`)');
    expect(contentEn).toContain('supervisor mode access prevention (SMAP)');
    expect(contentZh).toContain('允許（透過 `copy_from_user()`）');
    expect(contentZh).toContain('SMAP（supervisor mode access prevention）');
  });
});
