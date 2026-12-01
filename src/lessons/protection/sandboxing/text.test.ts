import { ITEMS } from './model';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('sandboxing lesson text', () => {
  it('Fix5: a filter sees only the path pointer, and the string can change', () => {
    expect(content_en).toContain('time-of-check-to-time-of-use');
  });

  it('Fix5: quiz notes that CAP_SYS_ADMIN does not include binding low ports', () => {
    expect(quiz).toContain('does not even include it');
  });

  it('Fix7: quiz 3 does not say UID 0 grants nothing at all (owner permissions still apply)', () => {
    expect(quiz).not.toContain('UID 0 alone grants nothing special');
    expect(quiz).not.toContain('光是 UID 0 並沒有特別的權力');
    expect(quiz).toContain('ordinary owner permissions apply');
  });

  it('Fix7: expand BPF', () => {
    expect(content_en).toContain('BPF (Berkeley Packet Filter)');
    expect(content_zh).toContain('BPF（Berkeley Packet Filter）');
  });

  it('Fix13 U12 Q2: seccomp strict mode kills the calling thread (the process when single-threaded)', () => {
    const strict = ITEMS.find((i) => i.id === 'strict')!;
    expect(strict.a.en).toContain(
      'kills the calling thread with `SIGKILL` (the whole process when it has one thread)',
    );
    expect(strict.a['zh-TW']).toContain('殺掉呼叫的執行緒（行程只有一個執行緒時就是整個行程）');
  });

  it('Fix14 L-sandboxing-01: the bounding set masks file permitted capabilities, not inheritable ones', () => {
    const all = JSON.stringify(ITEMS);
    expect(all).not.toContain('no exec can bring it back');
    expect(all).toContain('drop the capability from the inheritable set too');
    expect(all).toContain('還得把該項從 inheritable 集合中一起移除');
  });
});
