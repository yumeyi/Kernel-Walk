import quiz from './quiz';
import { describe, expect, it } from 'vitest';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import { strings } from './strings';

describe('race-condition lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(conventions_zh).toContain('嘗試推進已完成或正因互斥鎖而阻塞（blocked）的執行緒時，');
    expect(conventions_zh).not.toContain(
      '嘗試推進已完成或正因互斥鎖而阻塞（blocking）的執行緒時，',
    );
  });

  it('Fix7: quiz 1 has no two options with the same “own copy” idea', () => {
    const q = quiz[0]!;
    if (q.kind !== 'choice') throw new Error('quiz 1 is a choice question');
    const copies = q.options.filter((o) => /own copy/.test(o.en));
    expect(copies).toHaveLength(1);
  });
  it('Fix8: conventions name the versions and steps as the screen does', () => {
    expect(conventions_en).toContain(
      `*${strings.en['mode.race']}* version (load, add or sub, store)`,
    );
    expect(conventions_en).toContain(`*${strings.en['mode.mutex']}* version`);
    expect(conventions_zh).toContain(
      `「${strings['zh-TW']['mode.race']}」版本為 3 步（讀、加或減、寫）`,
    );
    expect(conventions_zh).toContain(`「${strings['zh-TW']['mode.mutex']}」版本`);
    for (const c of [conventions_en, conventions_zh])
      expect(c).not.toMatch(/`(race|mutex|compute)`/);
  });
});
