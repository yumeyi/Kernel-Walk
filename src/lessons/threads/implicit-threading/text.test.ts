import { describe, expect, it } from 'vitest';
import conventionsEnFix6 from './conventions.en.mdx?raw';
import conventionsZhFix6 from './conventions.zh-TW.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import content_en from './content.en.mdx?raw';
import { strings } from './strings';
import { N_RANGE } from './engine';

describe('implicit-threading lesson text', () => {
  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('CPU 核心數，對於會花時間阻塞（block）在 I/O ');
    expect(content_zh).not.toContain('CPU 核心數，對於會花時間阻塞（blocking）在 I/O ');
  });
  it('Fix6: conventions use the labels on screen, not code identifiers', () => {
    for (const text of [conventionsEnFix6, conventionsZhFix6])
      expect(text).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`|`[A-Z]+_[A-Z_]+`/);
  });

  it('Fix7: conventions give the fork-join leaf and combine costs', () => {
    expect(conventionsEnFix6).toContain('A leaf range takes as many ticks as it has elements');
    expect(conventionsZhFix6).toContain('葉節點區間的耗時等於它的元素數');
  });

  it('Fix7: zh narration says 單位時間, not tick', () => {
    for (const v of Object.values(strings['zh-TW'])) expect(v).not.toMatch(/\btick\b/);
  });
  it('Fix10 L-implicit-threading-02: en conventions give the same n ranges as zh and the engine', () => {
    for (const [lo, hi] of Object.values(N_RANGE)) {
      expect(conventionsEnFix6).toContain(`${lo}–${hi}`);
      expect(conventionsZhFix6).toContain(`${lo}–${hi}`);
    }
    expect(conventionsEnFix6).toContain('at most 12');
  });

  it('Fix13 U03 question 3: static has no scheduling overhead, not no overhead at all', () => {
    expect(content_en).toContain('no scheduling overhead');
    expect(content_zh).toContain('沒有分配工作的 overhead（額外負擔）');
  });

  it('Fix14 L-implicit-threading-01: many runtimes, not all, use work stealing', () => {
    expect(content_en).not.toContain('real implementations use **work stealing**');
    expect(content_en).toContain(
      'Many runtimes (Java’s `ForkJoinPool`, Clang’s OpenMP runtime `libomp`) use **work stealing**',
    );
    expect(content_en).toContain('GCC’s libgomp uses one shared queue per team of threads');
    expect(content_zh).not.toContain('實際的實作使用**工作竊取**');
    expect(content_zh).toContain(
      '許多執行環境（Java 的 `ForkJoinPool`、Clang 的 OpenMP 執行環境 `libomp`）使用**工作竊取**',
    );
    expect(content_zh).toContain('GCC 的 libgomp 則是每組執行緒共用一個佇列');
  });
});
