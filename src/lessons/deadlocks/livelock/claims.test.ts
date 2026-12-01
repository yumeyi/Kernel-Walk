import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { LIMITS, metrics, simulate } from './engine';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import quiz from './quiz';

describe('livelock: the tick-by-tick walk-through matches the engine', () => {
  it('fixed back-off: take, fail, release, back off, and tick 4 is tick 0 again', () => {
    quoted('deadlocks/livelock/content.en.mdx', 'tick 0');
    quoted('deadlocks/livelock/content.en.mdx', 'tick 1');
    quoted('deadlocks/livelock/content.en.mdx', 'tick 2');
    quoted('deadlocks/livelock/content.en.mdx', 'tick 3');
    quoted('deadlocks/livelock/content.en.mdx', 'tick 4');
    quoted('deadlocks/livelock/content.zh-TW.mdx', '第 0 個 tick');
    quoted('deadlocks/livelock/content.zh-TW.mdx', '第 1 個 tick');
    quoted('deadlocks/livelock/content.zh-TW.mdx', '第 2 個 tick');
    quoted('deadlocks/livelock/content.zh-TW.mdx', '第 3 個 tick');
    quoted('deadlocks/livelock/content.zh-TW.mdx', '第 4 個 tick');
    // the state with tick = k + 1 shows what both threads did in tick k
    const after = simulate('fixed', 0).map((s) => s.state);
    const did = (k: number) => after[k + 1]!.events.map((e) => `${e.who} ${e.key}`);
    expect(did(0)).toEqual(['T1 ev.first', 'T2 ev.first']);
    expect(after[1]!.owner).toEqual([0, 1]); // T1 holds a, T2 holds b
    expect(did(1)).toEqual(['T1 ev.fail', 'T2 ev.fail']);
    expect(did(2)).toEqual(['T1 ev.release', 'T2 ev.release']);
    expect(after[3]!.owner).toEqual([null, null]);
    expect(did(3)).toEqual(['T1 ev.wait', 'T2 ev.wait']);
    // at the start of tick 4 the situation is the one at the start of tick 0
    expect(after[4]!.tick).toBe(4);
    expect(after[4]!.repeating).toBe(true);
    expect(after[3]!.repeating).toBe(false);
  });
});

describe('livelock Fix10', () => {
  it('U06-2: a few random seeds (about 3 in 1,000) are cut off at the 40-tick cap', () => {
    expect(conventions_en).toContain('about 3 in 1,000');
    expect(conventions_zh).toContain('約千分之三');
    let cut = 0;
    for (let seed = 0; seed <= LIMITS.maxSeed; seed++)
      if (metrics(simulate('random', seed)).truncated) cut++;
    expect(LIMITS.maxTicks).toBe(40);
    expect(cut).toBeGreaterThan(0);
    expect(cut / (LIMITS.maxSeed + 1)).toBeGreaterThan(0.002);
    expect(cut / (LIMITS.maxSeed + 1)).toBeLessThan(0.004);
  });

  it('U06-3: the fixed-mode banner appears after four ticks (ticks 0–3)', () => {
    expect(content_en).toContain('appear after four ticks');
    expect(content_zh).toContain('在四個 tick 之後出現');
    const after = simulate('fixed', 0).map((s) => s.state);
    expect(after.findIndex((s) => s.repeating)).toBe(4);
    expect(after[4]!.tick).toBe(4);
  });

  it('L-livelock-01: only the back-off livelock needs symmetry (receive livelock does not)', () => {
    expect(content_en).toContain('This back-off livelock needs symmetry.');
    expect(content_zh).toContain('這種互相退避的活結需要對稱性。');
    expect(quiz[1]!.explanation.en).toMatch(/^The back-off livelock needs symmetry/);
    expect(quiz[1]!.explanation['zh-TW']).toMatch(/^互相退避的活結需要對稱性/);
  });
});
