import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('access-matrix-implementation lesson text', () => {
  it('Fix5: tokens are 權杖, not certificates', () => {
    expect(content_zh).toContain('權杖（token）');
    expect(content_zh).not.toContain('憑證（certificate）');
  });

  it('Fix10 L-access-matrix-implementation-01: ACL is spelled out once per page', () => {
    expect(content_zh).toContain('## ACL\n');
    expect(content_zh.split('ACL（access-control list').length - 1).toBe(1);
    expect(content_en).toContain('access-control lists (ACLs)');
  });

  it('Fix11 Gap: capabilities avoid the confused deputy that ambient authority allows', () => {
    expect(content_en).toContain('the **confused deputy** problem');
    expect(content_en).toContain('*ambient authority*');
    expect(content_zh).toContain('**困惑代理人問題**（confused deputy problem）');
    expect(content_zh).toContain('*周遭權限*（ambient authority）');
  });
});
