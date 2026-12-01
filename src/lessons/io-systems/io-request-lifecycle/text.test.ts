import { describe, expect, it } from 'vitest';
import { code } from './code';
import contentEn from './content.en.mdx?raw';
import contentZh from './content.zh-TW.mdx?raw';
import { strings } from './strings';
import quiz from './quiz';

describe('io-request-lifecycle lesson text', () => {
  it('Fix9: narration names the CPU-copies strip as shown, not the engine field', () => {
    const en = Object.values(strings.en).join('\n');
    const zh = Object.values(strings['zh-TW']).join('\n');
    expect(en + zh).not.toContain('cpuCopies');
    expect(en).toContain(`(${strings.en['strip.copy']}: 1)`);
    expect(zh).toContain(`（${strings['zh-TW']['strip.copy']}：1）`);
  });

  it('Fix10: EOI goes to the interrupt controller, not to a device register', () => {
    const all = [contentEn, contentZh, code.code, JSON.stringify(strings)].join('\n');
    expect(all).not.toContain('DEV_EOI');
    const line = code.code.split('\n')[code.marks['isr-eoi']![0]! - 1]!;
    expect(line).toMatch(/eoi\(\);.*interrupt controller/);
  });

  it('Fix10: the NVMe driver does not use irq_poll; blk_rq_map_sg is dated', () => {
    for (const c of [contentEn, contentZh]) {
      expect(c).not.toContain('irq_poll');
      expect(c).toContain('blk_rq_map_sg()');
      expect(c).toContain('6.17');
    }
  });

  it('Fix10 L-io-request-lifecycle-03: the 4 mode switches assume P1 preempts P2 at interrupt return', () => {
    expect(contentEn).toContain(
      'This assumes the woken P1 preempts P2 on the way out of the interrupt',
    );
    expect(contentZh).toContain('這裡假設被喚醒的 P1 在中斷返回時就搶占 P2');
    const q = quiz.find((x) => x.kind === 'number' && x.answer === 4)!;
    expect(q.prompt.en).toContain('preempted by `P1` when the interrupt returns');
    expect(q.prompt['zh-TW']).toContain('在中斷返回時被 `P1` 搶占');
  });

  it('Fix13 L-io-request-lifecycle-01: Q2 says the kernel, not the ISR, skips the page-cache insertion', () => {
    const prompts = quiz.map((q) => q.prompt.en).join('\n');
    expect(prompts).not.toContain(
      'read the hardware status register and skip page-cache insertion',
    );
    expect(prompts).toContain(
      'finds ERR_BIT set, why must the kernel skip the page-cache insertion?',
    );
  });
});
