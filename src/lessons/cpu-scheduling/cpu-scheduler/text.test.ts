import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { codeFor } from './code';
import { ALGORITHMS, queueCount } from './engine';
import { strings } from './strings';

describe('cpu-scheduler lesson text', () => {
  it('Fix5: MLFQ needs a priority boost against starvation', () => {
    expect(content_en).toContain('**boost**');
  });

  it('Fix7: conventions state the MLFQ exception to "continue when alone", and the aging rule', () => {
    expect(conventions_en).toContain(
      'In MLFQ (multilevel feedback queue) an expired quantum always demotes the process',
    );
    expect(conventions_zh).toContain('MLFQ 中配額到期一律把行程降一層');
    expect(conventions_en).toContain('Aging interval');
    expect(conventions_zh).toContain('老化間隔');
    expect(conventions_en).toContain('no periodic priority boost');
  });
  it('Fix8: conventions give the MLQ setup with the labels on screen', () => {
    expect(queueCount('mlq')).toBe(2);
    expect(strings.en['in.queue']).toBe('Queue');
    expect(strings.en['in.quantum']).toBe('Time quantum');
    expect(conventions_en).toContain(
      'MLQ has two queues, chosen per process in the **Queue** column',
    );
    expect(conventions_en).toContain(
      'round robin with the **Time quantum**, Q1 (background) is FCFS',
    );
    expect(conventions_zh).toContain('由每個行程的「佇列」欄決定');
    expect(strings['zh-TW']['in.queue']).toBe('佇列');
    expect(strings['zh-TW']['in.quantum']).toBe('時間配額');
  });

  it('Fix10 L-gap-06: MLFQ allotment is charged across bursts; here a process has no I/O', () => {
    expect(content_en).toContain(
      '**Allotment**: real MLFQs charge all the time a job uses at a level, across bursts',
    );
    expect(content_zh).toContain('累計工作在同一層用掉的所有時間（allotment）');
    expect(conventions_en).toContain(
      'one CPU burst with no I/O, so it leaves a level only by using up',
    );
    expect(conventions_zh).toContain('只有用完配額才會離開所在的層');
  });

  it('Fix10 L-x3-04: the case-studies link uses that lesson’s title', () => {
    expect(content_en).toContain('">Case Studies: Windows & Solaris</LessonLink>');
    expect(content_zh).toContain('">排程實例：Windows 與 Solaris</LessonLink>');
  });

  it('Fix14: conventions say a tie never preempts and cover a challenger at the moment a switch completes', () => {
    expect(conventions_en).toContain('A tie never preempts');
    expect(conventions_zh).toContain('平手不會搶占');
    expect(conventions_en).toContain(
      'arrives or is raised by aging at the moment the switch completes',
    );
    expect(conventions_zh).toContain('在切換完成的那一刻到達或因老化提升的行程也一樣');
  });

  it('Fix14: CFS "picks" the least weighted CPU time (no "always runs")', () => {
    expect(content_en).not.toContain('always runs the task');
    expect(content_en).toContain('Picks the task that has received the least weighted CPU time');
    expect(content_zh).not.toContain('永遠執行');
  });

  it('Fix14: the first dispatch is not a context switch in the code panel either', () => {
    for (const alg of ALGORITHMS) {
      const code = codeFor(alg).code;
      expect(code, alg).not.toMatch(/if \(next != last_run\)/);
      expect(code, alg).toContain('last_run != NULL && next != last_run');
    }
  });
});
