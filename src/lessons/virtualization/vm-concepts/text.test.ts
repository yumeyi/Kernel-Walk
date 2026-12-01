import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { ITEMS, TOURS } from './model';

describe('vm-concepts lesson text', () => {
  it('Fix5: name type 2 hypervisors 寄居式 as the quiz does', () => {
    expect(content_zh).toContain('寄居式');
  });
  it('Fix8: Try this describes the cards the questions actually select', () => {
    expect(TOURS.map((t) => [t.id, t.select])).toEqual([
      ['esxi', 'type1'],
      ['laptop', 'type2'],
      ['cloud', 'consolidation'],
    ]);
    expect(ITEMS.find((n) => n.id === 'isolation')!.name).toEqual({
      en: 'Isolation',
      'zh-TW': '隔離',
    });
    expect(content_en).toContain(
      'the ESXi question selects the type 1 card and the laptop question the type 2 card',
    );
    expect(content_zh).toContain('雲端那題選取「整併」');
    expect(content_en).not.toContain('ESXi against Workstation');
  });
  it('Fix8: zh gives VMM its English full name', () => {
    expect(content_zh).toContain('又稱 virtual machine monitor（VMM）');
  });

  it('Fix10 U13-3: the Popek–Goldberg properties also carry the paper’s names', () => {
    for (const t of [content_en, content_zh])
      for (const w of ['equivalence', 'efficiency', 'resource control']) expect(t).toContain(w);
  });
});
