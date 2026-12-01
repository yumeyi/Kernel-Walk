import content_zh_fix13 from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { codeFor } from './code';
import { METHODS, simulate } from './engine';
import { PRESETS } from './presets';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';

describe('allocation-methods lesson text', () => {
  it('Fix5: the FAT needs caching for speed, not to work at all', () => {
    expect(content_en).toContain('cached in memory to be fast');
    expect(content_en).not.toContain('the table must be in memory (');
  });

  it('Fix7: conventions state that a moved contiguous file may overlap its old place', () => {
    expect(conventions_en).toContain('its own blocks count as free during that first-fit search');
    expect(conventions_zh).toContain('搜尋時把它自己原本的區塊也當作空閒');
  });

  it('Fix7: linked and FAT extend() append n blocks, not one', () => {
    for (const m of ['linked', 'fat'] as const)
      expect(codeFor(m).code, m).toMatch(/for \(int i = 0; i < n; i\+\+\)/);
  });
  it('Fix8: extent growth uses the blocks behind the file only if all n are free', () => {
    // X = 0–1, A = 2–4, block 6 occupied; deleting X frees 0–1. Growing A by 2: 5 is free but 6 is
    // not, so A takes the lowest-numbered free blocks 0 and 1 instead of 5.
    const end = simulate({
      method: 'extent',
      occupied: [6],
      actions: [
        { kind: 'create', name: 'X', size: 2 },
        { kind: 'create', name: 'A', size: 3 },
        { kind: 'delete', name: 'X' },
        { kind: 'extend', name: 'A', blocks: 2 },
      ],
    }).at(-1)!.state;
    expect(codeFor('extent').code).toContain(
      'if (blocks_free(last_block(f) + 1, n)) grow_last_extent(f, n);',
    );
    expect(end.files.find((f) => f.name === 'A')!.blocks).toEqual([2, 3, 4, 0, 1]);
    expect(conventions_en).toContain(
      'only if all of them are free; otherwise it takes the lowest-numbered free blocks',
    );
    expect(conventions_zh).toContain('全部空閒才用它們；否則改取編號最小的空閒區塊');
  });

  it('Fix10 L-allocation-methods-03: after deleting middle files, only contiguous fails to create E', () => {
    const p = PRESETS.find((x) => x.id === 'fragmentation')!;
    const failed = METHODS.filter((method) =>
      simulate({ ...p.input, method }).some((s) => s.narration.key.startsWith('n.fail')),
    );
    expect(failed).toEqual(['contiguous']);
    expect(content_en).toContain('while all the other methods succeed');
    expect(content_zh).toContain('其他方法（包括索引配置，indexed allocation）都成功');
  });
  it('Fix10 L-allocation-methods-01/02/04: table wording and the inode pointer kinds', () => {
    expect(content_en).not.toContain('(the File Allocation Table) |');
    expect(content_zh).not.toContain('（檔案配置表）中');
    expect(content_en).toContain('two reads; no external fragmentation');
    expect(content_zh).toContain('沒有外部碎片 |');
    expect(content_en).toContain('direct, single-, double- and triple-indirect pointers');
    expect(content_zh).toContain('直接、單層、雙層與三層間接指標');
  });

  it('Fix13 L-allocation-methods-01: COW file systems still rewrite the root pointer in place', () => {
    expect(content_en).not.toContain('never overwrite blocks in place');
    expect(content_en).toContain('apart from the root pointer that commits each update (');
    expect(content_zh_fix13).not.toContain('從不原地覆寫區塊');
    expect(content_zh_fix13).toContain(
      '除了提交更新的根指標之外，不會就地覆寫使用中的資料與 metadata',
    );
  });

  it('Fix14 L-allocation-methods-01/02: chattr +C exception; only ext4 grew extents from ext2/3', () => {
    expect(content_en).toContain('turn off copy-on-write for a file’s data with `chattr +C`');
    expect(content_zh_fix13).toContain('Btrfs 也可用 `chattr +C` 讓個別檔案的資料不採寫入時複製');
    expect(content_en).not.toContain('extended in ext4, XFS and Btrfs');
    expect(content_en).toContain('XFS and Btrfs were designed around extents from the start');
    expect(content_zh_fix13).not.toContain('ext4、XFS 與 Btrfs 則以 **extent** 擴充它');
    expect(content_zh_fix13).toContain('XFS 與 Btrfs 則從一開始就以 extent 設計');
  });
});
