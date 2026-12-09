import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { codeFor } from './code';
import { AGING_PERIOD, simulate, TASKS } from './engine';
import { strings } from './strings';
import quiz from './quiz';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('liveness lesson text', () => {
  it('Fix5: name CFS versions and EEVDF', () => {
    expect(content_en).toContain(
      'CFS (Completely Fair Scheduler, 2.6.23–6.5) and EEVDF (Earliest Eligible Virtual Deadline First, since 6.6)',
    );
    expect(content_zh).toContain(
      'Linux CFS（Completely Fair Scheduler，完全公平排程器，2.6.23–6.5）',
    );
  });

  it('Fix5: 被阻塞 is glossed blocked, not blocking', () => {
    expect(content_zh).toContain('而被**阻塞**（blocked）');
    expect(content_zh).not.toContain('而被**阻塞**（blocking）');
  });

  it('Fix7: conventions give the aging period the engine uses and say the raise is kept', () => {
    expect(AGING_PERIOD).toBe(4);
    expect(conventions_en).toContain('every 4 such ticks in a row raise its priority by 1');
    expect(conventions_zh).toContain('連續累計 4 個 tick，優先權就加 1');
  });
  it('Fix8: quiz 2 says L releases the lock at time 10, after running tick 9', () => {
    const s = simulate('inversion', false).at(-1)!.state;
    expect(s.history[9]).toEqual(['blocked', 'done', 'run']); // tick 9: L runs, M is done
    expect(s.finished).toEqual([12, 9, 13]);
    const q = JSON.stringify(quiz[1]!.explanation);
    expect(q).toContain('L runs tick 9 and releases the lock at time 10');
    expect(q).toContain('L 執行第 9 個 tick，在時間 10 離開臨界區');
  });

  it('Fix10 U05-5: the ideal finish of H (tick 6) counts L’s remaining ticks under the lock, then H’s', () => {
    const [h, , l] = TASKS.inversion;
    const lockRun = (ops: (typeof TASKS.inversion)[number]['ops']) =>
      ops.find((o) => o.kind === 'run')!;
    const lRemaining = (lockRun(l!.ops) as { ticks: number }).ticks - (h!.arrival - l!.arrival);
    const hNeeds = (lockRun(h!.ops) as { ticks: number }).ticks;
    expect(lRemaining).toBe(2);
    expect(h!.arrival + lRemaining + hNeeds).toBe(6);
    const withInheritance = simulate('inversion', true);
    expect(withInheritance.at(-1)!.state.finished[0]).toBe(6);
    expect(strings.en['summary.inversion']).toContain(
      'L still has 2 ticks of work under the lock, so ideally H finishes by tick 6',
    );
    expect(strings['zh-TW']['summary.inversion']).toContain('L 持鎖還有 2 個 tick 的工作');
  });

  it('Fix13 L-liveness-01: Pathfinder follows Reeves (bus scheduler reset, selectLib fix)', () => {
    expect(content_en).not.toContain('watchdog');
    expect(content_zh).not.toContain('看門狗');
    expect(content_en).toContain(
      'until the bus scheduler found that the high-priority task had missed its deadline and reset the computer',
    );
    expect(content_en).toContain('for the semaphores used by `select()`, including that one.');
    expect(content_zh).toContain(
      '直到匯流排排程工作發現高優先權工作錯過截止時間，於是重新啟動電腦',
    );
    expect(content_zh).toContain('替 `select()` 使用的號誌（包括那一把）開啟**優先權繼承**');
  });

  it('Fix14 M-liveness-01: the owner is raised before the blocked task sleeps, in the code as in the engine', () => {
    // The engine blocks H and raises L in the same tick, so L already runs at H's priority.
    const t = simulate('inversion', true);
    const s = t.find((x) => x.marks?.includes('lock-block'))!;
    expect(s.marks).toContain('inherit');
    expect(s.state.events.map((e) => e.key)).toContain('ev.inherit');
    const code = codeFor('inversion').code;
    expect(code.indexOf('m->owner->prio = current->prio')).toBeLessThan(
      code.indexOf('block(current, m);'),
    );
  });

  it('Fix14 L-liveness-02: the aging count restarts when a task runs, in the code as in the conventions', () => {
    simulate('starvation', true);
    const code = codeFor('starvation').code;
    expect(code).toContain('t->waited = 0;');
    expect(code.indexOf('t->waited = 0;')).toBeLessThan(code.indexOf('run(t);'));
    expect(conventions_en).toContain('The count restarts when the task runs');
  });

  it('Fix14 L-liveness-03: CFS/EEVDF avoid starvation among normal tasks; RT tasks still run first', () => {
    expect(content_en).toContain('avoid starvation among normal tasks by design');
    expect(content_en).toContain(
      'Real-time (`SCHED_FIFO`/`SCHED_RR`) tasks still run ahead of them',
    );
    expect(content_en).toContain('since 6.12 a deadline server for the fair class');
    expect(content_en).not.toContain('only RT throttling');
    expect(content_zh).toContain('在設計上就避免一般工作之間的飢餓');
    expect(content_zh).toContain('6.12 起由公平類別的 deadline server 提供');
  });

  // Fix16 L-U10-04: with the remedy off the code panel still aged every waiting task.
  it('the starvation code ages only when AGING is on, like the engine', () => {
    const code = codeFor('starvation').code;
    expect(code).toContain('if (AGING && w->waited % AGING_PERIOD == 0)');
    expect(code).not.toContain('/* AGING */');
    const ageLine = codeFor('starvation').marks.age!;
    expect(code.split('\n')[ageLine[0]! - 1]).toContain('w->prio++;');
  });
});
