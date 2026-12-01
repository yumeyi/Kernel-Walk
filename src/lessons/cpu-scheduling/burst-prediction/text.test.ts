import content_en from './content.en.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_zh from './content.zh-TW.mdx?raw';

describe('burst-prediction lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('就緒行程還要執行多少指令才會阻塞（block）於 I/O ');
    expect(content_zh).not.toContain('就緒行程還要執行多少指令才會阻塞（blocking）於 I/O ');
  });

  it('Fix7: k is defined before (1 − α)ᵏ is used', () => {
    expect(content_en).toContain('after *k* measured bursts its weight is `(1 − α)ᵏ`');
    expect(content_zh).toContain('量到 *k* 個 burst 之後，它的權重是 `(1 − α)ᵏ`');
  });
  it('Fix8: zh expands SJF and SRTF and calls the coefficients a geometric sequence', () => {
    expect(content_zh).toContain('SJF（Shortest-Job-First，最短工作優先）');
    expect(content_zh).toContain('SRTF（Shortest-Remaining-Time-First，最短剩餘時間優先）');
    expect(content_zh).toContain('等比數列衰減（幾何衰減）');
    expect(content_zh).not.toContain('等比級數');
  });

  it('Fix10 L-burst-prediction-01: SJF is optimal only when all jobs are ready together', () => {
    expect(content_en).toContain(
      'Shortest-Job-First (SJF), when all jobs are ready together, and its preemptive form',
    );
    expect(content_zh).toContain('所有工作同時就緒時的 SJF');
  });

  it('Fix13 U04-1: no unsourced claim that α ≈ 0.2–0.3 is common', () => {
    expect(content_en).not.toContain('0.2–0.3');
    expect(content_zh).not.toContain('0.2–0.3');
    expect(content_en).toContain('**`α = 0.5`** (textbook choice):');
    expect(content_zh).toContain('**`α = 0.5`**（教科書的選擇）：');
  });
});
