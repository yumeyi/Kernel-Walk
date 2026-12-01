import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { ITEMS } from './model';
import ioMeta from '../../io-systems/io-request-lifecycle/meta';

describe('fs-structures lesson text', () => {
  it('Fix6: Open-File Tables is not said to show the directory cache', () => {
    expect(contentEn).not.toContain('shows the first three interacting');
    expect(contentZh).not.toContain('展示了前三者如何互動');
  });

  it('Fix6: the system-wide open-file table points at the in-memory inode', () => {
    const sys = ITEMS.find((i) => i.name.en === 'System-wide open-file table')!;
    expect(sys.sub.en).toContain('pointer to the in-memory inode');
    expect(sys.sub['zh-TW']).not.toContain('副本');
  });

  it('Fix10: NTFS directories are B-tree indexes, not names stored “instead” in MFT records', () => {
    const dir = ITEMS.find((i) => i.id === 'directory')!;
    expect(dir.note!.en).toContain('B-tree');
    expect(dir.note!.en).not.toContain('instead');
    expect(dir.note!['zh-TW']).toContain('B-tree 索引');
  });

  it('Fix10 U11-2: the open-file table entry points to the in-memory inode (role and sub agree)', () => {
    const text = JSON.stringify(ITEMS);
    expect(text).not.toContain('holds the in-memory inode');
    expect(text).toContain('points to the in-memory inode and holds');
    expect(text).not.toContain('存放記憶體中的 inode');
    expect(text).toContain('指向記憶體中的 inode，並存放');
  });
  it('Fix10 X3-2: ext4 block groups have their own bitmaps, not copies', () => {
    expect(contentEn).not.toContain('copies of the allocation bitmaps');
    expect(contentEn).toContain('each with its own allocation bitmaps and inode table');
  });
  it("Fix10 L-x3-04: the io-request-lifecycle link text is that lesson's title", () => {
    expect(contentEn).toContain(
      `<LessonLink id="io-request-lifecycle">${ioMeta.title.en}</LessonLink>`,
    );
    expect(contentZh).toContain(
      `<LessonLink id="io-request-lifecycle">${ioMeta.title['zh-TW']}</LessonLink>`,
    );
  });
});
