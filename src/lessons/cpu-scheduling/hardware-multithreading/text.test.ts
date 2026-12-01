import { describe, expect, it } from 'vitest';
import conventionsZh from './conventions.zh-TW.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { compareModes } from './engine';
import { PRESETS } from './presets';
import quiz from './quiz';

describe('hardware-multithreading lesson text', () => {
  it('Fix5: no unexplained IPC in zh-TW', () => {
    expect(content_zh).toContain('每個週期完成的指令數');
    expect(content_zh).not.toContain('提升 IPC');
  });

  it('Fix6: zh-TW conventions let stalls overlap whenever both threads stall', () => {
    expect(conventionsZh).not.toContain('若在同一週期發射兩道 `M`，兩個停頓可重疊');
    expect(conventionsZh).toContain('不論兩道 `M` 是否在同一週期發射');
  });

  it('Fix6: 管線沖刷 is glossed once, not with a nested gloss', () => {
    expect(content_zh).toContain('**管線沖刷**（pipeline flush）');
    expect(content_zh).not.toContain('（沖出）');
  });
  it('Fix8: Try this says only coarse-grained pays pipeline flushes', () => {
    const p = PRESETS.find((x) => x.id === 'coarse-flush')!;
    const m = Object.fromEntries(compareModes(p.input).map((r) => [r.mode, r.metrics]));
    expect(m.coarse!.flushCycles).toBeGreaterThan(0);
    expect(m.fine!.flushCycles).toBe(0);
    expect(content_en).toContain('while fine-grained switching pays no flush');
    expect(content_zh).toContain('細粒度的切換則沒有沖刷成本');
  });

  it('Fix10 L-hardware-multithreading-01/02: SMT is not only Intel two-way; Q4 says coarse is slower, not power', () => {
    expect(content_zh).toContain(
      '例如 Intel 的 **Hyper-Threading** 或 AMD 的 SMT，允許多條硬體執行緒',
    );
    expect(content_en).toContain('(SMT), such as Intel **Hyper-Threading** or AMD’s SMT');
    const q4 = quiz[3]!.explanation;
    expect(q4['zh-TW']).not.toContain('浪費電力');
    expect(q4['zh-TW']).toContain('此例甚至比單執行緒更慢');
    expect(q4.en).toContain('even slower than single-threaded');
    const preset = PRESETS.find((p) => p.id === 'coarse-flush')!;
    const cmp = Object.fromEntries(compareModes(preset.input).map((x) => [x.mode, x.metrics]));
    expect(cmp.coarse!.cycles).toBeGreaterThan(cmp.single!.cycles);
  });

  it('Fix13 U04-2: SMT throughput gain is the sourced 15–30%, not 15–35%', () => {
    expect(content_en).not.toContain('35%');
    expect(content_zh).not.toContain('35%');
    expect(content_en).toContain('about 15–30% on mixed workloads');
    expect(content_zh).toContain('約 15–30% 的整體吞吐量');
  });
});
