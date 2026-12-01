import fix9_strings from './strings?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { simulate } from './engine';
import QUIZ from './quiz';
import { strings } from './strings';

describe('hardware-virtualization lesson text', () => {
  it('Fix5: expand VMCS, EPT and NPT', () => {
    expect(content_en).toContain('virtual-machine control structure');
  });

  it('Fix5: zh-TW glosses trap-and-emulate in Chinese, not English', () => {
    expect(content_zh).toContain('Trap-and-emulate（陷入並模擬，');
    expect(content_zh).not.toContain('Trap-and-emulate（trap-and-emulate，');
  });
  it('Fix9: zh says the hypervisor has not allocated real memory (配置實體記憶體, as in vm-memory)', () => {
    expect(fix9_strings).toContain('還沒有替這個 guest-physical page 配置實體記憶體');
    expect(fix9_strings).not.toContain('支撐');
  });

  it('Fix10 L-hardware-virtualization-01: the EPT scenario says it skips cpuid', () => {
    const t = simulate('ept');
    const touch = t.find((s) => s.narration.key === 'step.touch')!;
    expect(touch.state.line).toBe(2); // the cpuid line (1) is skipped
    expect(strings.en['step.touch']).toContain('skips the `cpuid` line');
    expect(strings['zh-TW']['step.touch']).toContain('略過 `cpuid` 那一行');
  });

  it('Fix10 U13-2: an EPT violation is mostly lazy allocation or MMIO emulation', () => {
    const q = QUIZ.find((x) => x.prompt.en.includes('EPT violation'))!;
    expect(q.explanation.en).not.toContain('deliver a fault to the guest');
    expect(q.explanation.en).toContain('memory-mapped I/O (MMIO)');
    expect(q.explanation['zh-TW']).not.toContain('把錯誤傳給客體');
    expect(q.explanation['zh-TW']).toContain('配置一個 frame');
  });
});
