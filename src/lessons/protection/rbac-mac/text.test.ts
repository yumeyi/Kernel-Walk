import quiz from './quiz?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { OBJS, PROCS } from './model';
import { strings } from './strings';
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

describe('Fix16 L-U24-04/05: rbac-mac narration as shown', () => {
  const fill = (tpl: string, params: Record<string, unknown>, table: Record<string, string>) =>
    tpl.replace(/\{(\w+)\}/g, (_, k: string) => {
      const v = String(params[k] ?? '');
      return k === 'perm' ? (table[`perm.${v}`] ?? v) : v;
    });
  it('zh type-enforcement steps put no spaces around the permission word', () => {
    const zh = strings['zh-TW'] as Record<string, string>;
    let seen = 0;
    for (const proc of PROCS)
      for (const obj of OBJS)
        for (const perm of ['read', 'write'] as const)
          for (const s of simulate({ proc: proc.id, obj: obj.id, perm })) {
            const text = fill(zh[s.narration.key] ?? '', s.narration.params ?? {}, zh);
            expect(text, s.narration.key).not.toMatch(/[一-鿿] [一-鿿]/);
            seen += 1;
          }
    expect(seen).toBeGreaterThan(100);
  });
  it('en Bell–LaPadula sentences avoid “a unclassified” and a lower-case sentence start', () => {
    const en = strings.en as Record<string, string>;
    for (const [k, v] of Object.entries(en).filter(([k]) => /^mls\.(rule|final)\./.test(k))) {
      if (k.includes('blp')) expect(v, k).not.toMatch(/\ban? \{(obj|subj)\}/);
      expect(v, k).not.toMatch(/[.!?] \{(obj|subj)\}/);
    }
  });
});
