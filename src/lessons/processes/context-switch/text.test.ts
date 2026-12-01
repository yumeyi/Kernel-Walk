import { describe, expect, it } from 'vitest';
import * as fix8_strings_ts from './strings';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';

describe('context-switch lesson text', () => {
  it('Fix8: expand TCB where the thread scenario starts', () => {
    expect(JSON.stringify(fix8_strings_ts)).toContain(
      'but each has its own registers and stack, saved in its own thread control block (TCB).',
    );
    expect(JSON.stringify(fix8_strings_ts)).toContain(
      '但各有自己的暫存器與 stack，存在各自的 TCB（thread control block，執行緒控制區塊）中。',
    );
  });
  it('Fix10 D2: On real systems notes that KPTI and Spectre mitigations make switches costlier', () => {
    expect(content_en).toContain('kernel page-table isolation (KPTI), in Linux since 4.15');
    expect(content_zh).toContain('Linux 4.15 起的核心 page table 隔離');
    expect(content_en).toContain('flush the branch predictors');
  });

  it('Fix14 L-context-switch-01: context_switch() calls switch_mm_irqs_off(), not switch_mm()', () => {
    for (const c of [content_en, content_zh]) {
      expect(c).toContain('`switch_mm_irqs_off()`');
      expect(c).not.toContain('`switch_mm()`');
    }
  });
});
