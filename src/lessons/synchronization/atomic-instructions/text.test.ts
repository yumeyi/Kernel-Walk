import fix8_content_en from './content.en.mdx?raw';
import fix8_content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import { explore, ROUNDS } from './engine';
import { strings } from './strings';

describe('atomic-instructions lesson text', () => {
  it('Fix5: a spin lock pays off below the cost of sleeping (two switches)', () => {
    expect(quiz).toContain('two context switches');
    expect(quiz).not.toContain('shorter than a context switch');
  });

  it('Fix6: bounded-waiting test-and-set clears waiting[i] on entry', () => {
    expect(content_en).toContain('on getting in sets `waiting[i] = false`');
    expect(content_zh).toContain('進入後立刻設 `waiting[i] = false`');
  });
  it('Fix8: expand MCS', () => {
    expect(fix8_content_en).toContain(
      'queue-based locks (the MCS lock, named after Mellor-Crummey and Scott) let each waiter',
    );
    expect(fix8_content_zh).toContain(
      '以佇列為基礎的鎖（MCS lock，以 Mellor-Crummey 與 Scott 命名）讓',
    );
  });
  it('Fix9: futex is expanded at its first use', () => {
    expect(content_en).toContain('futex (fast userspace mutex)');
    expect(content_zh).toContain('<Term id="futex" first />');
  });

  it('Fix10 L-atomic-instructions-01: RISC-V has CAS with Zacas (ratified 2023)', () => {
    expect(content_en).toContain('POWER, and RISC-V without the Zacas extension, ratified 2023)');
    expect(content_zh).toContain('以及未實作 2023 年批准之 Zacas 擴充的 RISC-V）');
  });

  it('Fix10 L-atomic-instructions-02: the hint explains the 3 as a limit of two rounds', () => {
    expect(ROUNDS).toBe(2);
    for (const id of ['tas', 'swap', 'cas'] as const)
      expect(explore(id).maxCounters.overtakes).toBe(2 * ROUNDS - 1);
    expect(strings.en['verify.overtakesHint']).toContain('tops out at 3');
    expect(strings['zh-TW']['verify.overtakesHint']).toContain('最多是 3');
  });

  it('Fix10 L-atomic-instructions-03: zh “Try this” quotes the Verifier label as shown', () => {
    expect(content_zh).toContain(
      `「${strings['zh-TW']['verify.overtakes'].replace('：{n}', '')}」`,
    );
  });

  it('Fix13 L-atomic-instructions-01: spin-lock history and qspinlock spinning are exact', () => {
    expect(content_en).not.toContain('plain test-and-set based');
    expect(content_en).toContain(
      'a `lock btsl` test-and-set in 2.2, an atomic decrement of the lock byte from 2.4',
    );
    expect(content_zh).toContain(
      '2.2 是 `lock btsl` 的 test-and-set，2.4 起改為對鎖位元組做原子遞減',
    );
    // qspinlock: the head spins on the lock word, only later waiters on their own node.
    expect(content_en).not.toContain('each waiter spins on its own cache line');
    expect(content_zh).not.toContain('每個等待者在自己的 cache line 上自旋');
    expect(content_en).toContain(
      'the waiter at the head spins on the lock word and the others each spin on their own per-CPU queue node',
    );
    expect(content_zh).toContain(
      '排在最前面的等待者在鎖字組上自旋，其餘各自在自己的 per-CPU 佇列節點上自旋',
    );
  });
});
