import content_en from './content.en.mdx?raw';
import quiz from './quiz';
import { strings } from './strings';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';

describe('mounting lesson text', () => {
  it('Fix5: pseudo file systems are 偽檔案系統, not VFS', () => {
    expect(content_zh).toContain('偽檔案系統');
    expect(content_zh).not.toContain('沒有磁碟的虛擬檔案系統');
  });

  it('Fix7: en conventions also say a device is mounted in one place only (preset “two” shows the refusal)', () => {
    expect(conventions_en).toContain('each device is mounted in at most one place at a time');
  });

  it('Fix7: zh glosses namespace at its first use in the body', () => {
    expect(content_zh).toContain('namespace（命名空間；');
  });

  it('Fix10 L-mounting-01: zh defines the mount point with the hiding, as en does', () => {
    expect(content_zh).toContain(
      '**掛載點**（mount point）：那個既有的目錄；掛載期間，它原本的內容會被遮蔽',
    );
  });

  it('Fix13 L-mounting-01: hidden files are unreachable only by a lookup through the mount point', () => {
    expect(content_en).not.toContain('no path reaches it');
    expect(content_en).toContain(
      'a descriptor opened earlier, a current directory inside it, or a bind mount',
    );
    expect(content_zh).not.toContain('沒有任何路徑到得了它');
    expect(content_zh).toContain('經由 `/mnt` 的路徑查找到不了它');
  });
  it('Fix13 L-mounting-02: the EBUSY question says it runs as root, so “only root” is not also true', () => {
    expect(quiz[1]!.prompt.en).toMatch(/^Running as root/);
    expect(quiz[1]!.prompt['zh-TW']).toMatch(/^你以 root 執行/);
  });

  it('Fix14 R2-mounting-01: quiz and narration say hidden files are unreachable only through the mount point', () => {
    const all = [
      ...quiz.map((q) => q.explanation.en + q.explanation['zh-TW']),
      strings.en['step.mountHide'],
      strings.en['step.mountHide.one'],
      strings['zh-TW']['step.mountHide'],
    ].join('\n');
    expect(all).not.toMatch(/simply unreachable|become(s)? unreachable|無法到達/);
    expect(strings.en['step.mountHide']).toContain('can no longer be reached through {at}');
    expect(strings['zh-TW']['step.mountHide']).toContain('經由 {at} 再也到不了');
  });
});
