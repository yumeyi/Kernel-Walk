import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { REGIONS } from './model';
import { describe, expect, it } from 'vitest';
import quiz from './quiz';

describe('fs-case-studies lesson text', () => {
  it('Fix10 L-fs-case-studies-01: Q1 explanation is not “X is the heart of X”; MFT written as in the lesson', () => {
    const q = quiz[0]!;
    expect(q.explanation.en).toMatch(/^The table is the heart of FAT \(File Allocation Table\)/);
    expect(q.explanation['zh-TW']).toMatch(/^這張表是 FAT/);
    expect(q.explanation.en).toContain('MFT (master file table)');
  });

  it('Fix13 L-fs-case-studies-01: a FAT32 file is at most 4 GiB − 1 byte', () => {
    expect(content_en).toContain('a FAT32 file is at most 4 GiB − 1 byte');
    expect(content_en).not.toContain('cannot exceed 4 GiB');
    expect(content_zh).toContain('FAT32 單一檔案最大 4 GiB − 1 位元組');
  });
  it('Fix13 L-fs-case-studies-02: NTFS 3.0+ records hold a security ID; descriptors live in $Secure', () => {
    const text = JSON.stringify(REGIONS);
    expect(text).not.toContain('file name(s), security descriptor, and $DATA');
    expect(text).toContain('the security descriptor itself is stored once in $Secure');
    expect(text).toContain('安全描述子本身集中存放在 $Secure 中共用');
  });
  it('Fix13 L-fs-case-studies-03: COW file systems still rewrite the root pointer in place', () => {
    expect(content_en).not.toContain('drop in-place updates entirely');
    expect(content_en).toContain('only the root pointer');
    expect(content_zh).not.toContain('完全放棄就地更新');
    expect(content_zh).toContain('只有根指標');
  });

  it('Fix14 L-fs-case-studies-01: FAT2 is the table’s only redundancy; FAT32 has a backup boot sector', () => {
    const notes = REGIONS.map((r) => r.note).filter((n) => n !== undefined);
    const fat = notes.find((n) => n.en.startsWith('The second copy'))!;
    expect(fat.en).toContain('the table’s only redundancy (FAT32 also keeps a backup boot sector)');
    expect(fat['zh-TW']).toContain('這張表唯一的備援（FAT32 另有開機磁區的備份）');
  });
});
