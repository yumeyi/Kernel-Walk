import { describe, expect, it } from 'vitest';
import { ITEMS as JVM_ITEMS } from './model';
import content_en from './content.en.mdx?raw';

describe('emulation-jvm lesson text', () => {
  it('Fix5: expand TCG and JIT', () => {
    expect(content_en).toContain('Tiny Code Generator');
  });

  it('Fix11 L: the Security Manager note reaches Java 24 (JEP 486)', () => {
    const text = JSON.stringify(JVM_ITEMS);
    expect(text).toContain('permanently disabled in Java 24');
    expect(text).toContain('並自 Java 24 起永久停用');
  });
});
