import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

describe('what-is-an-os explorer model', () => {
  it('the hardware "Example" names concrete hardware, not a property of a core', () => {
    const hw = ITEMS.find((i) => i.id === 'hw')!;
    for (const text of [hw.example.en, hw.example['zh-TW']]) {
      expect(text).toMatch(/\d+ GB/);
      expect(text).toContain('SSD');
      expect(text).not.toMatch(/instruction stream|一串指令/);
    }
  });
  it('Fix14 L-what-is-an-os-01: a wild pointer does not always cause a segmentation fault', () => {
    const control = ITEMS.find((i) => i.id === 'control')!;
    expect(control.example.en).not.toContain('causes a segmentation fault in that process only');
    expect(control.example.en).toContain('if it hits an unmapped address');
    expect(control.example['zh-TW']).not.toContain('只會讓那個行程發生 segmentation fault');
    expect(control.example['zh-TW']).toContain('指到未對應的位址時');
  });
});
