import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { strings } from './strings';

describe('segmentation-paging lesson text', () => {
  it('Fix10: RPL has one zh name; GDT and LDT are spelled out at first use', () => {
    const zh = [content_zh, conventions_zh, quiz, JSON.stringify(strings['zh-TW'])].join('\n');
    expect(zh).not.toContain('要求特權等級');
    expect(zh).not.toContain('要求的特權等級');
    expect(content_zh).toContain('**請求特權等級**（requested privilege level，RPL）');
    expect(content_en).toContain('TI = 0 selects the global descriptor table (GDT)');
    expect(content_zh).toContain('全域描述子表（global descriptor table，GDT）');
  });

  it('Fix5: an IA-32 limit is the largest legal offset', () => {
    expect(content_en).toContain('largest legal offset');
  });
  it('Fix8: the segment-register load example has a source operand', () => {
    for (const c of [content_en, content_zh]) {
      expect(c).toContain('`mov %ax, %ds`');
      expect(c).not.toContain('`mov %ds`');
    }
  });

  it('Fix13 L-segmentation-paging-01: loading SS with a not-present descriptor is #SS; a bad type or privilege is #GP', () => {
    expect(content_en).toContain(
      'a not-present descriptor raises #NP (#SS when it is loaded into SS), and a wrong type or privilege raises #GP',
    );
    expect(content_en).not.toContain('a bad stack-segment reference raises #SS');
    expect(content_zh).toContain('時則是 #SS），型別或特權不符發出 #GP');
  });
});
