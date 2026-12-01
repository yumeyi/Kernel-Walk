import quiz from './quiz';
import content_zh_fix7 from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';

describe('open-file-tables lesson text', () => {
  it('Fix7: the parent/child glosses sit on the right words', () => {
    expect(content_zh_fix7).toContain('父行程（parent process）與子行程（child process）');
    expect(content_zh_fix7).not.toContain('父子行程（child process）');
  });

  it('Fix13 L-open-file-tables-01: sharing an entry is not limited to dup() and fork()', () => {
    const text = JSON.stringify(quiz);
    expect(text).not.toContain('Only dup() and fork()');
    expect(text).not.toContain('只有 dup() 與 fork()');
    expect(text).toContain('passing it over a UNIX socket');
    expect(text).toContain('或經 UNIX socket 傳遞');
  });
});
