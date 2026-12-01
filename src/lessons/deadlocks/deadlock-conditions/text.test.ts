import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { conditions, simulate, threadStatus } from './engine';
import quiz from './quiz';
import { codeFor } from './code';

describe('deadlock-conditions lesson text', () => {
  it('Fix5: explain necessary vs. sufficient with the right example', () => {
    expect(content_en).toContain('not *sufficient*');
    expect(content_en).not.toContain('They are *necessary* conditions, not sufficient');
  });

  it('Fix10 M-deadlock-conditions-01 (D1 a): conventions name the textbooks that file trylock under no preemption', () => {
    expect(conventions_en).toContain(
      '(ch. 32) and Silberschatz et al., *Operating System Concepts* 10th ed. (§8.5.3), list the same protocol under *no preemption*',
    );
    expect(conventions_zh).toContain('第 10 版 §8.5.3 則把同一個協定歸在*不可搶占*');
    const q4 = quiz[3]!;
    // the old strawman (“the kernel takes the first lock away”) is gone; the remaining distractors are plainly wrong
    expect(JSON.stringify(q4)).not.toContain('kernel takes the first lock away');
    expect(q4.explanation.en).toContain('file this protocol under no preemption instead');
    expect(q4.explanation['zh-TW']).toContain('歸在不可搶占');
  });

  it('Fix10 M-deadlock-conditions-02 hint: T2 ×4 then T1 ×2 reaches hold-and-wait with T2 still running', () => {
    expect(content_en).toContain('step T2 four times, then T1 twice');
    expect(content_zh).toContain('先讓 T2 走四步，再讓 T1 走兩步');
    quoted('deadlocks/deadlock-conditions/content.zh-TW.mdx', '走四步');
    quoted('deadlocks/deadlock-conditions/content.zh-TW.mdx', '走兩步');
    const s = simulate(
      [1, 1, 1, 1, 0, 0].map((thread) => ({ thread })),
      'opposite',
    ).at(-1)!.state;
    const c = conditions(s);
    expect(c.holdAndWait).toBe(true);
    expect(c.circularWait).toBe(false);
    expect(s.deadlock).toBe(false);
    expect(threadStatus('opposite', s, 1)).toBe('ok');
  });

  it('Fix13 L-deadlock-conditions-01: locks are mutexes with an owner, like the code panel', () => {
    expect(conventions_en).not.toContain('Locks are binary semaphores');
    expect(conventions_en).toContain(
      'Locks are mutexes: each is held by exactly one thread, and only that thread releases it',
    );
    expect(conventions_zh).not.toContain('鎖是二元號誌');
    expect(conventions_zh).toContain(
      '鎖是互斥鎖（mutex）：每把鎖恰好由一個執行緒持有，也只有它能釋放',
    );
    expect(codeFor('opposite').code).toContain('pthread_mutex_lock');
  });

  it('Fix14 L-deadlock-conditions-01: idle CPUs hold for blocking locks; lockup detectors are kernel-only', () => {
    expect(content_en).toContain(
      'With blocking locks the program does not crash and no CPU is busy',
    );
    expect(content_en).toContain('Threads deadlocked on spinlocks keep their CPUs busy instead');
    expect(content_en).toContain('inside the Linux kernel, the soft- and hard-lockup detectors');
    expect(content_zh).toContain('使用阻塞式的鎖時，程式不會當掉，也沒有 CPU 在忙');
    expect(content_zh).toContain('在 Linux 核心內，soft／hard lockup 偵測器會回報這種 CPU');
  });
});
