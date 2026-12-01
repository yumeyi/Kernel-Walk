import { describe, expect, it } from 'vitest';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';

describe('revocation lesson text', () => {
  it('Fix6: indirection deletes the table entry, not the capabilities (matches “never touches them”)', () => {
    expect(contentEn).not.toContain('back-pointers and indirection delete the capabilities');
    expect(contentZh).not.toContain('反向指標法與間接參照法把 capability 刪掉');
    expect(contentEn).toContain('indirection deletes the table entry they point through');
    expect(contentZh).toContain('間接參照法刪掉它們所經過的表項目');
  });

  it('Fix10: a Windows access token does not expire; BSD revoke() is for devices', () => {
    expect(contentEn).toContain('A Windows access token, by contrast, does not expire');
    expect(contentEn).not.toContain('Windows security tokens, Kerberos');
    expect(contentZh).toContain('登入時發給的權杖（access token）則不會到期');
    expect(contentEn).toContain('detaches a device (typically a terminal)');
    expect(contentZh).toContain('一個裝置檔（通常是終端機）');
  });

  it('Fix14 L-revocation-01: Linux checks only the permission bits at open(); SELinux re-checks', () => {
    expect(contentEn).toContain('Linux checks the permission bits only at `open()`');
    expect(contentEn).toContain('SELinux does re-check open files on read and write');
    expect(contentZh).toContain('Linux 只在 `open()` 時檢查權限位元');
    expect(contentZh).toContain('會在每次 read／write 時重新檢查已開啟的檔案');
  });
});
