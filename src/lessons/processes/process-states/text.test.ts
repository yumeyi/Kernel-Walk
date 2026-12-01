import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import quiz from './quiz?raw';
import codeSrc from './code?raw';
import { strings } from './strings';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('process-states lesson text', () => {
  it('Fix5: quiz glosses 阻塞 as blocked (the state)', () => {
    expect(quiz).toContain('阻塞（blocked）');
    expect(quiz).not.toContain('就緒還是阻塞（blocking）');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });
  it('Fix10 L-x3-04: the process-lifecycle link uses its title', () => {
    expect(content_en).toContain('>Process Creation and Termination</LessonLink>');
    expect(content_zh).toContain('>行程建立與終止</LessonLink>');
  });

  it('Fix10 U02-1: never swapping out the running process is this model’s choice, not a rule', () => {
    expect(strings.en['no.swapOut']).toContain('in this model');
    expect(strings.en['no.swapOut']).not.toContain('can be swapped out');
    expect(strings['zh-TW']['no.swapOut']).toContain('在這個模型中');
    expect(conventionsEnFix6).toContain('Running → Ready, suspended');
    expect(conventionsZhFix6).toContain('執行 → 就緒、暫停');
    expect(codeSrc).not.toContain('cannot be swapped out');
  });

  it('Fix13 L-process-states-01: waiting can also lead to blocked-suspended', () => {
    expect(content_en).toContain(
      'leaves *waiting* for *ready* (or, if swapped out, for blocked-suspended)',
    );
    expect(content_zh).toContain('行程離開 *waiting* 時會到 *ready*（若被換出則到「阻塞、暫停」）');
    expect(content_en).not.toContain('only to *ready*');
  });
});
