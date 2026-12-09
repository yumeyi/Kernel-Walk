import quiz from './quiz';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import { PRESETS } from './presets';
import { simulate } from './engine';
import { strings } from './strings';

describe('live-migration lesson text', () => {
  it('Fix5: the dirty rate is in MB/s of distinct pages', () => {
    expect(conventions_en).toContain('MB/s');
    expect(conventions_en).not.toContain('number of *unique* pages');
  });

  it('Fix7: a round-limit result does not call a multi-second downtime “only”', () => {
    const t = simulate({
      memoryMB: 4096,
      bandwidthMBps: 1000,
      dirtyMBps: 900,
      thresholdMB: 50,
      maxRounds: 1,
      throttlePct: 0,
    });
    const last = t.at(-1)!;
    // Fix16 M-U26-03: 1.9 × the memory is not called "long and heavy"
    expect(last.narration.key).toBe('step.resultLimitLight');
    expect(Number(last.narration.params?.ms)).toBeGreaterThan(3000);
    for (const k of ['step.resultLimit', 'step.resultLimitLight'] as const) {
      expect(strings.en[k]).not.toMatch(/\bonly\b/);
      expect(strings['zh-TW'][k]).not.toContain('只有');
    }
  });

  it('Fix10 L-live-migration-01: past the round limit the downtime grows steadily, not in a jump', () => {
    const base = PRESETS[0]!.input;
    const run = (dirtyMBps: number) => simulate({ ...base, dirtyMBps }).at(-1)!;
    const atLimit = run(864);
    expect(atLimit.narration.key).toBe('step.resultLimit');
    expect(run(862).narration.key).not.toBe('step.resultLimit');
    expect(Math.round(atLimit.state.downtimeMs! / 10) * 10).toBe(80);
    const near = run(950);
    expect(near.narration.key).toBe('step.resultLimit');
    expect(Math.round(near.state.downtimeMs! / 100) / 10).toBe(0.9);
    expect(content_en).toContain('about 80 ms at 864 MB/s, about 0.9 s at 950 MB/s');
    expect(content_zh).toContain('864 MB/s 時約 80 ms，950 MB/s 時約 0.9 s');
    expect(content_en).not.toContain('blows up');
    expect(content_zh).not.toContain('暴增');
  });

  it('Fix14 L-live-migration-01: during post-copy a failure of either host loses the VM', () => {
    expect(content_en).not.toContain('always completes');
    expect(content_en).toContain('a failure of either host mid-way loses the VM');
    expect(content_zh).not.toContain(
      '一定能完成，但 <Term id="page-fault" first /> 要等網路，而且目的地在中途失效',
    );
    expect(content_zh).toContain('中途任一台主機失效都會失去 VM');
    const all = JSON.stringify(quiz);
    expect(all).toContain('if either host fails mid-way');
    expect(all).toContain('如果任一台主機在中途失效');
  });
});
