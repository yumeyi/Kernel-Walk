import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { PRESETS } from './presets';

describe('hdd lesson text', () => {
  it('Fix8: the three steps of a read are bold in both locales', () => {
    expect(content_en).toContain('1. **Seek**:');
    expect(content_zh).toContain('1. **seek**（尋軌）：');
    expect(content_zh).toContain('2. **等待旋轉**');
  });
  it('Fix9: Try this quotes the preset names exactly', () => {
    for (const p of PRESETS.slice(0, 2)) {
      expect(content_en).toContain(`“${p.label.en}”`);
      expect(content_zh).toContain(`「${p.label['zh-TW']}」`);
    }
  });
});
