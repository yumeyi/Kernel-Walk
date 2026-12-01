import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';

describe('memory-barriers lesson text', () => {
  it('Fix5: expand TSO on first use', () => {
    expect(content_en).toContain('*total store order*');
    expect(content_zh).toContain('*total store order*');
  });

  it('Fix10 U05-4: the SDM reference names the revision its section number belongs to', () => {
    expect(meta.references).toContain(
      'Intel 64 and IA-32 Architectures Software Developer’s Manual, Vol. 3A, revision 080 (June 2023), §9.2 (Memory Ordering; §8.2 in earlier revisions)',
    );
  });

  it('Fix13 L-memory-barriers-01: herd7 simulates a memory model, litmus7 runs on hardware', () => {
    expect(content_en).not.toContain('`herd7` and `litmus7` explore litmus tests');
    expect(content_en).toContain(
      '`herd7` computes which outcomes a memory model allows for litmus tests like these, and `litmus7` runs them on real hardware.',
    );
    expect(content_zh).not.toContain('`herd7` 與 `litmus7` 等工具則能在真實硬體上');
    expect(content_zh).toContain(
      '`herd7` 依記憶體模型算出這類 litmus 測試允許哪些結果，`litmus7` 則在真實硬體上執行它們。',
    );
  });
});
