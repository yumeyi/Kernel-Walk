import quiz from './quiz?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { PROCS } from './model';
import conv_en11 from './conventions.en.mdx?raw';
import conv_zh11 from './conventions.zh-TW.mdx?raw';

describe('rbac-mac lesson text', () => {
  it('Fix5: UNIX mode bits are permission bits, not the CPU mode bit', () => {
    expect(content_zh).toContain('權限位元（mode bits）');
    expect(content_zh).not.toContain('模式位元（mode bit）');
  });

  it('Fix5: quiz glosses Bell–LaPadula once', () => {
    expect(quiz).toContain('Bell–LaPadula 模型');
    expect(quiz).not.toContain('Bell–LaPadula（Bell–LaPadula model）');
  });
  it('Fix8: the denial names the layers as on screen, never the unexplained TE', () => {
    const by = simulate({ proc: 'httpd-root', obj: 'shadow', perm: 'read' }).at(-1)!.narration
      .params!.by;
    expect(by).toBe('MAC');
    const names = PRESETS.map((p) => p.label.en).join(' | ');
    expect(names).not.toMatch(/\bTE\b/);
    expect(content_en).not.toMatch(/\bTE\b/);
    expect(content_zh).toContain('**MAC**（mandatory access control）');
  });

  it('Fix11 L: conventions name the sneaky process by its on-screen label', () => {
    const label = PROCS.find((p) => p.id === 'sneaky')!.label;
    expect(conv_en11).not.toContain('`sneaky`');
    expect(conv_zh11).not.toContain('`sneaky`');
    expect(conv_en11).toContain(`“${label.en}”`);
    expect(conv_zh11).toContain(`「${label['zh-TW']}」`);
  });
});
