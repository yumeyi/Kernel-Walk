import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { strings } from './strings';

describe('kernel-architectures lesson text', () => {
  it('Fix10 L-kernel-architectures-01: the IRP expansion does not repeat “packet”', () => {
    expect(conventions_en).not.toContain('packet) packet');
    expect(conventions_zh).not.toContain('封包）封包');
  });
  it('Fix10 L-kernel-architectures-02: a cached layered request stops at the layer that serves it', () => {
    expect(strings.en['init.layered']).not.toContain('every request passes through every layer');
    expect(strings['zh-TW']['init.layered']).not.toContain('都要穿過每一層');
  });
  it('Fix10 L-kernel-architectures-03: the text names the checkbox as the screen does', () => {
    for (const t of [content_en, conventions_en])
      expect(t).toContain(`**${strings.en['in.cached']}**`);
    for (const t of [content_zh, conventions_zh])
      expect(t).toContain(`「${strings['zh-TW']['in.cached']}」`);
  });
  it('Fix10 L-gap-07: On real systems introduces unikernels and library OSes', () => {
    expect(content_en).toContain('A **unikernel**');
    expect(content_zh).toContain('**Unikernel**');
    expect(content_en).toContain('*library OS*');
  });
});
