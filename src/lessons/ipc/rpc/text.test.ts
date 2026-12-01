import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz';

describe('rpc lesson text', () => {
  it('Fix5: exclusive create is 獨占建立 in zh-TW', () => {
    expect(content_zh).toContain('獨占建立');
    expect(content_zh).not.toContain('互斥（mutual exclusion）的 `create`');
  });

  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('並**阻塞**（block）等待');
    expect(content_zh).not.toContain('並**阻塞**（blocking）等待');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix14 L-rpc-01 / L-X3-01: a data-center round trip is about 100 µs, as in Storage Hierarchy', () => {
    expect(content_en).not.toContain('hundreds of microseconds or more for a network round trip');
    expect(content_en).toContain('about 100 µs for a network round trip within a data center');
    expect(content_zh).not.toContain('一次網路往返至少數百微秒');
    expect(content_zh).toContain('同一資料中心內的網路往返約 100 微秒');
  });
  it('Fix14 L-rpc-02: HTTP, not REST, defines PUT as idempotent', () => {
    const q = JSON.stringify(quiz);
    expect(q).not.toContain('REST (representational state transfer) makes PUT idempotent');
    expect(q).toContain('HTTP defines PUT as idempotent');
    expect(q).toContain('HTTP 把 PUT 定為冪等');
  });
});
