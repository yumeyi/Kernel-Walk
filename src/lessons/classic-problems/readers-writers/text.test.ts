import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('readers-writers lesson text', () => {
  it('Fix9: RCU is expanded at its first use', () => {
    expect(content_en).toContain('read-copy-update');
    expect(content_zh).toContain('<Term id="rcu" first />');
  });

  it('Fix10 L-readers-writers-01: glibc ignores PREFER_WRITER_NP; only the NONRECURSIVE kind prefers writers', () => {
    for (const mdx of [content_en, content_zh]) {
      expect(mdx).toContain('`PTHREAD_RWLOCK_PREFER_WRITER_NONRECURSIVE_NP`');
      expect(mdx).toContain('`PTHREAD_RWLOCK_PREFER_WRITER_NP`');
    }
    expect(content_en).toContain('glibc ignores `PTHREAD_RWLOCK_PREFER_WRITER_NP`');
    expect(content_zh).toContain('glibc 會忽略 `PTHREAD_RWLOCK_PREFER_WRITER_NP`');
  });
});
