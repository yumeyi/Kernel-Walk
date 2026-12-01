import conventionsEn from './conventions.en.mdx?raw';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import { strings as strings_fix7 } from './strings';
import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('links lesson text', () => {
  it('Fix7: the zh comparison tab uses the zh terms', () => {
    expect(strings_fix7['zh-TW']['panel.compare']).toBe('硬連結與符號連結');
  });

  it('Fix10 L-x3-02: the only hard links to a directory are `.` and `..`', () => {
    expect(contentEn).toContain('the only hard links to a directory are the `.` and `..` entries');
    expect(contentZh).toContain('指向目錄的硬連結只有核心自己維護的 `.` 與 `..`');
  });

  it('Fix13 L-links-01: “2 plus subdirectories” is the ext4 rule, not Btrfs', () => {
    expect(contentEn).toContain(
      'on traditional file systems such as ext4, a directory’s link count is 2 plus',
    );
    expect(contentEn).toContain('(Btrfs always reports 1)');
    expect(contentZh).toContain(
      '在 ext4 等傳統檔案系統上，目錄的連結數是 2 加上子目錄的數目（Btrfs 一律回報 1）',
    );
  });

  it('Fix13 L-links-02: zh conventions say every new name (also ln, ln -s, mv) takes the lowest free letter', () => {
    expect(conventionsZh).not.toContain('建立或複製檔案時自動配置');
    expect(conventionsZh).toContain(
      '每個新名稱（建立檔案、ln、ln -s、cp、mv）都自動取尚未使用的最低字母',
    );
  });

  it('Fix14 L-links-01: a symlink starts with link count 1; Linux ln can hard-link the link itself', () => {
    expect(conventionsEn).toContain('link count 1 when created');
    expect(conventionsZh).toContain('建立時連結數為 1');
    expect(strings_fix7.en['step.lnSym']).toContain('hard-link the symbolic link itself');
    expect(strings_fix7['zh-TW']['step.lnSym']).toContain('替符號連結本身建立硬連結');
  });

  it('Fix14 S-links-02: hard links fail across mounts too (EXDEV)', () => {
    expect(contentEn).toContain('not even across two mounts');
    expect(contentZh).toContain('同一個檔案系統的兩個掛載點');
  });
});
