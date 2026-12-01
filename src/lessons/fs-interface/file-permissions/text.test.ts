import { describe, expect, it } from 'vitest';
import en from '@/i18n/en.json';
import zh from '@/i18n/zh-TW.json';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('file-permissions lesson text', () => {
  it('Fix5: give the umask formula', () => {
    expect(content_en).toContain('requested & ~umask');
  });

  it('Fix6: the ACL note names the Inputs tab that exists, and users are rows', () => {
    const enText = JSON.stringify(strings.en);
    const zhText = JSON.stringify(strings['zh-TW']);
    expect(enText).toContain(`on the ${en['panel.inputs']} tab`);
    expect(zhText).toContain(`「${zh['panel.inputs']}」頁籤`);
    expect(enText).not.toContain('the Mode tab');
    expect(zhText).not.toContain('「模式」頁籤');
    expect(content_en).toContain('each user’s row');
    expect(content_zh).toContain('每位使用者那一列');
  });

  it('Fix10 L-file-permissions-01: zh does not repeat 強制存取控制 after the link', () => {
    expect(content_zh.split('強制存取控制').length - 1).toBe(1);
    expect(content_zh).toContain('（role-based access control 與 mandatory access control）');
  });
  it('Fix10 S-gap-04: permissions bind only the running OS; a moved disk needs encryption', () => {
    expect(content_en).toContain('enforced only by the running operating system');
    expect(content_en).toContain('<LessonLink id="cryptography-basics">');
    expect(content_zh).toContain('只由正在執行的作業系統強制執行');
    expect(content_zh).toContain('<LessonLink id="cryptography-basics">');
  });

  it('Fix13 L-file-permissions-01: setuid/setgid are cleared only for writers without CAP_FSETID', () => {
    expect(content_en).not.toContain('clears them when the file is modified');
    expect(content_en).toContain('without the `CAP_FSETID` capability');
    expect(content_zh).not.toContain('檔案被修改時核心會清掉它們');
    expect(content_zh).toContain('沒有 `CAP_FSETID` 能力的行程');
  });
  it('Fix13 L-file-permissions-02: a default ACL replaces the umask, still capped by the mode', () => {
    expect(content_en).toContain('default ACL, the umask is ignored');
    expect(content_en).toContain('still limited by the requested mode');
    expect(content_zh).toContain('default ACL，就不套用 umask');
    expect(content_zh).toContain('但仍受要求的模式限制');
  });

  it('Fix14 D11 (U10 doubt 2): read-only mounts and the immutable attribute also deny', () => {
    expect(content_en).toContain(
      '`noexec` or `ro`, and the immutable attribute set by `chattr +i`',
    );
    expect(content_zh).toContain(
      '`noexec`、`ro` 之類的掛載選項，以及 `chattr +i` 設定的不可變屬性',
    );
  });
});
