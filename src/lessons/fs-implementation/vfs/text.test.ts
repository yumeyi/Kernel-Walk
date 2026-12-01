import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('vfs lesson text', () => {
  it('Fix13 L-vfs-01: a superblock belongs to a file-system instance, not to each mount', () => {
    expect(content_en).not.toContain('one per mount |');
    expect(content_en).toContain('one per mounted file-system instance (bind mounts share it)');
    expect(content_zh).not.toContain('每次掛載一個');
    expect(content_zh).toContain('每個已掛載的檔案系統實例一個（bind mount 共用同一個）');
  });
});
