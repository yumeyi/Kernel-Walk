import * as fix8_quiz_ts from './quiz';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { ITEMS } from './model';

describe('paravirtualization lesson text', () => {
  it('Fix5: the vm-memory link belongs to the balloon driver', () => {
    expect(content_en).toContain('balloon driver (<LessonLink id="vm-memory" />)');
  });

  it('Fix5: expand HVM', () => {
    expect(content_en).toContain('hardware virtual machine (HVM) guest');
  });

  it('Fix7: PVH is not an unmodified kernel with PV drivers', () => {
    const hybrid = ITEMS.find((x) => x.id === 'pvhvm')!;
    for (const text of [hybrid.b.en, hybrid.b['zh-TW']]) {
      expect(text).not.toMatch(/PVHVM (and|與) PVH/);
      expect(text).toMatch(/PVH (is not|不屬於)/);
    }
  });
  it('Fix8: define a Xen driver domain', () => {
    expect(JSON.stringify(fix8_quiz_ts)).toContain(
      'In Xen a domain is a virtual machine (VM), and a driver domain is one that owns a real device.',
    );
    expect(JSON.stringify(fix8_quiz_ts)).toContain(
      '在 Xen 中，domain（域）指的就是一台 VM（virtual machine，虛擬機器），驅動程式 domain 則是擁有真實裝置的那一台。',
    );
  });
});
