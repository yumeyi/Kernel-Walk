import content_zh_fix7 from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('dual-mode lesson text', () => {
  it('Fix6: ARM exception levels count the other way from x86 rings', () => {
    expect(contentEn).toContain('numbered the other way round (EL0 is the least privileged');
    expect(contentZh).toContain('但編號方向相反（EL0 特權最低');
  });

  it('Fix7: the zh heading matches en (Rings) and the body’s protection ring, not “Privilege ring”', () => {
    expect(content_zh_fix7).toContain('## Ring 與其他 CPU');
    expect(content_zh_fix7).not.toContain('Privilege ring');
  });
  it('Fix10 D7: IDT is 中斷描述子表 in zh', () => {
    expect(contentZh).toContain('中斷描述子表（interrupt descriptor table，IDT）');
    expect(contentZh).not.toContain('中斷描述表');
  });
});
