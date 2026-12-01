import meta from './meta';
import fix9_quiz from './quiz?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { strings } from './strings';

describe('trap-and-emulate lesson text', () => {
  it('Fix8: Try this says the hypervisor appears as the translator in the third scenario', () => {
    expect(strings.en['runner.translator']).toBe('hypervisor (translator)');
    expect(content_en).toContain('in the third it appears only once, as the translator');
    expect(content_zh).toContain('第三個情境中，它只以翻譯器的身分出現一次');
    expect(content_en).not.toContain('appears only in the first two');
  });
  it('Fix8: expand cli and IF', () => {
    expect(content_en).toContain('`cli` (clear the interrupt flag, which disables interrupts)');
    expect(content_en).toContain('IF (the interrupt flag)');
    expect(content_zh).toContain('`cli`，清除中斷旗標以關閉中斷');
    expect(content_zh).toContain('IF（interrupt flag，中斷旗標）');
  });
  it('Fix9: vCPU is expanded; the quiz does not say per-vCPU', () => {
    expect(JSON.stringify(strings.en)).toContain('vCPU (virtual CPU)');
    expect(JSON.stringify(strings['zh-TW'])).toContain('vCPU（虛擬 CPU）');
    expect(fix9_quiz).not.toContain('per-vCPU');
  });

  it('Fix13 L-trap-and-emulate-01: pushf is still unprivileged on x86, not only on early x86', () => {
    for (const locale of ['en', 'zh-TW'] as const) {
      expect(strings[locale]['step.pushfLeak']).not.toMatch(/early x86|早期的 x86/);
      expect(strings[locale]['step.resultBroken']).not.toMatch(/Old x86|舊的 x86/);
    }
    expect(strings.en['step.pushfLeak']).toContain('x86 does not make it *privileged*');
    expect(strings.en['step.resultBroken']).toContain(
      'before VT-x/AMD-V pure trap-and-emulate was not enough',
    );
    expect(strings['zh-TW']['step.pushfLeak']).toContain('x86 並未把它設為*特權*指令');
    expect(strings['zh-TW']['step.resultBroken']).toContain('在 VT-x／AMD-V 之前');
  });
  it('Fix13 L-trap-and-emulate-02 / Fix14 R2-trap-and-emulate-01: Q2 says popf ignores IF, neither traps', () => {
    expect(fix9_quiz).toContain(
      '`pushf` reads the real flags and `popf` silently ignores a change to IF; neither traps in user mode',
    );
    expect(fix9_quiz).toContain('`popf` 默默忽略對 IF 的修改，在使用者模式下都不會陷入');
    expect(fix9_quiz).not.toContain('read or change privileged state in user mode');
    expect(fix9_quiz).not.toContain('behave differently in user mode but do not trap');
  });

  it('Fix14 R2-trap-and-emulate-02: the lesson does not say “the original x86”; smsw needs UMIP to fault', () => {
    expect(content_en).not.toMatch(/original x86/);
    expect(content_zh).not.toMatch(/原本的 x86/);
    expect(content_en).toContain(
      '`pushf`/`popf` still are not; `smsw` faults outside ring 0 only once the OS enables UMIP',
    );
    expect(content_zh).toContain(
      '`pushf`／`popf` 至今仍是如此；`smsw` 則要在較新的 CPU 上由作業系統啟用 UMIP',
    );
  });

  it('Fix13 L-trap-and-emulate-01: the summary does not say only old x86 broke trap-and-emulate', () => {
    expect(meta.summary.en).not.toContain('old x86');
    expect(meta.summary['zh-TW']).not.toContain('舊的 x86');
    expect(meta.summary.en).toContain('why x86 broke this before hardware support');
  });
});
