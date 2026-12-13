import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conv_en from './conventions.en.mdx?raw';
import conv_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz';
import { strings } from './strings';

describe('interrupts lesson text', () => {
  it('Fix5: which PC is saved, and an On real systems section', () => {
    expect(content_en).toContain('for a fault it is the failing instruction itself');
    expect(content_zh).toContain('## 實際系統');
  });

  it('Fix7: quiz 1 does not claim every trap goes through the vector table (x86-64 syscall does not)', () => {
    const q = quiz[0]!;
    if (q.kind !== 'choice') throw new Error('quiz 1 is a choice question');
    for (const loc of ['en', 'zh-TW'] as const) {
      expect(q.explanation[loc]).toContain('syscall');
      expect(q.options.map((o) => o[loc]).join()).not.toMatch(/vector table|向量表/);
    }
  });

  it('Fix7: Try this names the scenario as the button does', () => {
    expect(content_en).toContain(`**${strings.en['scenario.nested']}**`);
    expect(content_zh).toContain(`「**${strings['zh-TW']['scenario.nested']}**」`);
  });
  it('Fix10 L-interrupts-01: nested handlers finish, not run, in priority order', () => {
    expect(strings.en['nested.resume']).toContain('Higher-priority handlers finished first');
    expect(strings['zh-TW']['nested.resume']).toContain('較高優先權的處理常式先完成');
    expect(strings.en['nested.resume']).not.toContain('ran in priority order');
  });
  it('Fix10 D7: IDT is 中斷描述子表 and spelled out at its first use', () => {
    expect(content_en).toContain('the <Term id="idt" />, or IDT');
    expect(content_zh).toContain('<Term id="idt" />，interrupt descriptor table，簡稱 IDT');
    expect(content_zh).not.toContain('中斷描述表');
  });

  it('Fix11 L: bottom halves include threaded IRQs; tasklets give way to BH workqueues', () => {
    expect(content_en).toContain('| The <Term id="softirq" /> mechanism |');
    expect(content_en).toContain('| Workqueues |');
    expect(content_en).toContain('| Threaded IRQs |');
    expect(content_en).toContain('bottom-half (BH) workqueues, added in Linux 6.9');
    expect(content_zh).toContain('| threaded IRQ | 處理常式在核心執行緒中執行 |');
    expect(content_zh).toContain('Linux 6.9 加入的 BH（bottom half）workqueue');
  });
  it('Fix13 L-interrupts-01: the cascaded 8259 pair orders IRQs 0, 1, 8–15, 3–7', () => {
    expect(conv_en).toContain('the order is IRQ 0, 1, 8–15, 3–7');
    expect(conv_zh).toContain('順序是 IRQ 0、1、8–15、3–7');
    expect(conv_en).not.toContain('a lower IRQ number means higher priority');
    expect(conv_zh).not.toContain('IRQ 編號越小優先權越高');
  });

  it('Fix13 D2: the conventions say vectors are 32 + IRQ and Linux uses 0x30 + IRQ', () => {
    expect(conv_en).toContain('32 + IRQ remapping');
    expect(conv_en).toContain('0x30 + IRQ');
    expect(conv_zh).toContain('「32 + IRQ」重新對應');
    expect(conv_zh).toContain('0x30 + IRQ');
  });

  it('Fix13 L-interrupts-02: the masked request is taken after iret, not “as soon as” the IPL drops', () => {
    const q = quiz[1]!;
    if (q.kind !== 'choice') throw new Error('quiz 2 is a choice question');
    const right = q.options[q.answer]!;
    expect(right.en).toContain('after `iret`');
    expect(right['zh-TW']).toContain('`iret` 之後');
    expect(right.en).not.toContain('as soon as');
    expect(right['zh-TW']).not.toContain('立刻');
  });
  it('Fix14 L-interrupts-01: only exceptions the kernel cannot fix become signals', () => {
    expect(content_en).not.toContain('the kernel usually sends a signal');
    expect(content_en).toContain(
      '**Unfixable user-mode exception**: for one the kernel cannot fix',
    );
    expect(content_zh).not.toContain('核心通常會送出訊號');
    expect(content_zh).toContain('若核心無法排除（例如除以零');
  });
});
