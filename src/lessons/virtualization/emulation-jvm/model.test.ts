import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { ITEMS } from './model';

// Fix4 M-virtualization-04: the Rosetta box said run-time code falls back to JIT, then that code
// "that cannot be translated statically" is not covered; and it filed the 2006 Rosetta (a dynamic
// translator) under ahead-of-time translation.
describe('emulation-jvm Rosetta box', () => {
  const r = ITEMS.find((i) => i.id === 'rosetta')!;
  it('does not contradict its own JIT fallback', () => {
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(r.a[loc]).toMatch(/JIT|just-in-time/);
      expect(r.c[loc]).not.toMatch(/translated statically|無法靜態翻譯/);
    }
  });
  it('names what Rosetta 2 does not support, with versions, and labels the 2006 Rosetta', () => {
    expect(r.c.en).toMatch(/kernel extensions/);
    expect(r.c.en).toMatch(/macOS 15/);
    expect(r.c.en).toMatch(/AVX-512/);
    expect(r.b.en).toMatch(/dynamic translator/);
    expect(r.b['zh-TW']).toMatch(/動態翻譯器/);
  });
});

describe('emulation-jvm Rosetta naming (Fix6)', () => {
  it('the ahead-of-time box and text name Rosetta 2, not the dynamic 2006 Rosetta', () => {
    const aot = ITEMS.find((i) => i.id === 'rosetta')!;
    expect(aot.name.en).toContain('(Rosetta 2)');
    expect(aot.name['zh-TW']).toContain('（Rosetta 2）');
    expect(contentEn).not.toContain('(Rosetta)');
    expect(contentZh).not.toContain('（Rosetta）');
  });
});

describe('emulation-jvm profiling (Fix6)', () => {
  it('the text introduces profiling before the quiz relies on it', () => {
    expect(contentEn).toContain('which **profiling** finds');
    expect(contentZh).toContain('由 **profiling**（剖析：');
  });
});
