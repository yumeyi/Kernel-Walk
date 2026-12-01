import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('inode lesson text', () => {
  it('Fix13 L-inode-01: only the extent-tree root sits in the inode; old inodes keep the block map', () => {
    expect(content_en).not.toContain('stored in the inode itself');
    expect(content_en).toContain(
      'The root of the tree (up to four extents) sits in the inode itself',
    );
    expect(content_en).toContain('inodes without the extents flag still use the old block map');
    expect(content_zh).not.toContain('直接放在 inode 中');
    expect(content_zh).toContain('樹根（最多 4 個 extent）放在 inode 中');
    expect(content_zh).toContain('沒有 extent 旗標的 inode 仍用舊的區塊映射');
  });
});
