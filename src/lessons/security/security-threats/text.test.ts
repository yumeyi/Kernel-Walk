import { describe, expect, it } from 'vitest';
import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { ITEMS } from './model';

describe('security-threats lesson text', () => {
  it('Fix8: expand DoS and CVE', () => {
    expect(fix8_content_en).toContain(
      '| sniffing, man-in-the-middle, worms, denial of service (DoS) |',
    );
    expect(fix8_content_zh).toContain(
      '| 擷取封包、中間人、蠕蟲、阻斷服務（denial of service，DoS） |',
    );
    expect(fix8_content_en).toContain('the Common Vulnerabilities and Exposures (CVE) list');
    expect(fix8_content_zh).toContain('（CVE，Common Vulnerabilities and Exposures 清單中的編號）');
  });

  it('Fix10 U12-1: Secure Boot only blocks unsigned boot code; disk encryption protects the data', () => {
    const item = ITEMS.find((i) => i.id === 'physical')!;
    const c = { en: item.c.en, zh: item.c['zh-TW'] };
    for (const t of [fix8_content_en, c.en]) {
      expect(t).toContain('Secure Boot, which only blocks unsigned boot code');
      expect(t).toMatch(/full-disk encryption, (so|which keeps) a stolen disk/);
    }
    for (const t of [fix8_content_zh, c.zh]) {
      expect(t).toContain('只擋未簽章的開機程式');
      expect(t).toContain('被偷的磁碟');
    }
  });

  it('Fix13 L-security-threats-01: fail-safe defaults means default deny, not only fail-closed', () => {
    expect(fix8_content_en).toContain(
      '**Fail-safe defaults**: access is denied unless explicitly granted',
    );
    expect(fix8_content_zh).toContain(
      '**失效時採安全預設**（fail-safe defaults）：沒有明確授權就不給存取',
    );
  });
});
