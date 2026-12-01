import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { PRESETS } from './presets';

describe('access-matrix lesson text', () => {
  it('Fix5: AppArmor profiles are path-based, not type matrices', () => {
    expect(content_en).toContain('path-based profile');
    expect(content_en).not.toContain('SELinux and AppArmor policies are');
  });

  it('Fix14 L-access-matrix-01: the copy preset says “not onward”, like zh and the narration', () => {
    const p = PRESETS.find((x) => x.id === 'copy')!;
    expect(p.label.en).toBe('Copy right (*): lend a right, but not onward');
    expect(p.label.en).not.toContain('not forever');
  });
});
