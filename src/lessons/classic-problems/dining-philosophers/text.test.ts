import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import meta from './meta';

describe('dining-philosophers lesson text', () => {
  it('Fix10 U06-1: 1965 was the tape-drive exam problem; the philosophers came later (1971 manuscript)', () => {
    expect(content_en).not.toContain('Dijkstra posed this puzzle in 1965');
    expect(content_en).toContain('computers competing for tape drives');
    expect(content_en).toContain('own 1971 manuscript');
    expect(content_zh).toContain('爭用磁帶機');
    expect(content_zh).toContain('1971 年的手稿');
    expect(meta.references.join()).toContain('EWD 310');
  });
});
