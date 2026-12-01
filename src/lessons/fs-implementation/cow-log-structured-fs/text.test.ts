import { describe, expect, it } from 'vitest';
import { simulate } from './engine';
import { PRESETS } from './presets';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import ssdMeta from '../../mass-storage/nvm-ssd/meta';

describe('cow-log-structured-fs lesson text', () => {
  it('Fix5: the checkpoint region finds the inode map after a reboot', () => {
    expect(content_en).toContain('checkpoint region');
  });

  it('Fix10 U11-1: WAFL is influenced by LFS, not a descendant', () => {
    expect(content_en).toContain('it influenced NetApp’s WAFL');
    expect(content_en).not.toMatch(/descendants include NetApp/);
    expect(content_zh).toContain(
      'WAFL（有快照的寫入時複製，最初沒有 segment 與清理程式）也受它啟發',
    );
  });
  it('Fix10 L-cow-log-structured-fs-01: zh spells LFS out once, through the Term', () => {
    expect(content_zh).toContain('<Term id="log-structured-fs" first also="LFS" />');
    expect(content_zh).not.toContain('簡稱 LFS（');
  });
  it("Fix10 L-x3-04: the nvm-ssd link text is that lesson's title", () => {
    expect(content_en).toContain(`<LessonLink id="nvm-ssd">${ssdMeta.title.en}</LessonLink>`);
    expect(content_zh).toContain(`<LessonLink id="nvm-ssd">${ssdMeta.title['zh-TW']}</LessonLink>`);
  });

  it('Fix13 U11 Q2: WAFL was originally without segments or a cleaner (later added)', () => {
    expect(content_en).toContain('COW with snapshots, originally without segments or a cleaner');
    expect(content_zh).toContain('最初沒有 segment 與清理程式');
  });
  it('Fix13 S-cow-log-structured-fs-01: ZFS/Btrfs intent logs serve fsync(), not consistency', () => {
    expect(content_en).toContain('still keep a small intent log for `fsync()`');
    expect(content_zh).toContain('仍為 `fsync()` 保留小型的意圖日誌');
  });

  it('Fix14 L-cow-log-structured-fs-01: the cleaner preset never fills the log, and its name says so', () => {
    const p = PRESETS.find((x) => x.id === 'lfs-clean')!;
    const trace = simulate(p.actions, p.mode);
    expect(trace.some((st) => st.narration.key === 'lfs.full')).toBe(false);
    expect(p.label.en).toBe('Log-structured: the log nearly fills and the cleaner runs');
    expect(p.label['zh-TW']).toBe('Log-structured：日誌快滿了，清理程式開始運作');
    expect(content_en).toContain(`**${p.label.en}**`);
    expect(content_zh).toContain(`「${p.label['zh-TW']}」`);
  });
});
