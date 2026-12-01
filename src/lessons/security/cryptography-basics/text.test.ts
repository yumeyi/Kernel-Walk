import quiz from './quiz';
import { ITEMS } from './model';
import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('cryptography-basics lesson text', () => {
  it('Fix5: MAC here is a message authentication code, not mandatory access control', () => {
    expect(content_en).toContain('message authentication codes');
  });
  it('Fix8: expand TPM', () => {
    expect(fix8_content_en).toContain('TPMs (Trusted Platform Modules)');
    expect(fix8_content_zh).toContain('TPM（Trusted Platform Module，信賴平台模組）');
  });
  it('Fix10 L-cryptography-basics-01: HMAC and CNG are spelled out', () => {
    expect(fix8_content_en).toContain('HMAC (hash-based MAC)');
    expect(fix8_content_zh).toContain('HMAC（hash-based MAC，以雜湊為基礎的訊息鑑別碼）');
    expect(fix8_content_en).toContain('CNG (Cryptography Next Generation)');
    expect(fix8_content_zh).toContain('CNG（Cryptography Next Generation）');
  });

  it('Fix14 L-cryptography-basics-01: Q3 answer reads leaf to root (signed by the one above)', () => {
    const q = quiz.find((x) => x.prompt.en.includes('certificate chain'))!;
    const opts = q.kind === 'choice' ? q.options : [];
    expect(opts.map((o) => o.en)).toContain(
      'Each certificate is signed by the one above it, up to a root the client already trusts',
    );
    expect(JSON.stringify(quiz)).not.toContain('vouches for the next');
  });

  it('Fix14 D11 (U12 doubt 1): Debian weak keys counted per type, size and architecture', () => {
    const all = JSON.stringify(ITEMS);
    expect(all).toContain('about 32,767 keys per key type, key size and CPU architecture');
    expect(all).toContain('每種金鑰類型、長度與 CPU 架構只可能產生約 32,767 把');
    expect(all).not.toContain('32,768');
  });
});
