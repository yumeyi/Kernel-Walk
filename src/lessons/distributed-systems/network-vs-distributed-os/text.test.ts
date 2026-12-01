import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('network-vs-distributed-os lesson text', () => {
  it('Fix14 D11 (U13 doubt 1): /proc as an idea first appeared in 8th Edition Unix', () => {
    expect(content_en).not.toContain('descend from 8th Edition Unix');
    expect(content_en).toContain('processes as files, first appeared in 8th Edition Unix');
    expect(content_zh).not.toContain('都源自 8th Edition Unix');
    expect(content_zh).toContain('把行程當成檔案的 `/proc` 構想最早出現在 8th Edition Unix');
  });
});
