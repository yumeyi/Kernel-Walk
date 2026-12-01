import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';
import { codeFor } from './code';
import content_zh from './content.zh-TW.mdx?raw';
import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { metrics, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

describe('linux-cfs lesson text', () => {
  it('Fix5: define ve in the virtual-deadline formula', () => {
    expect(content_en).toContain('where `ve` is');
  });

  it('Fix6: the stage is above the lesson text, not below', () => {
    expect(content_en).toContain('the stage above uses the 6.8 order');
    expect(content_zh).toContain('上方舞台採用 6.8 起的排序');
  });

  it('Fix6: conventions name the kernel table, not the simulator constant', () => {
    for (const c of [conventions_en, conventions_zh]) {
      expect(c).toContain('`sched_prio_to_weight[]`');
      expect(c).not.toContain('SCHED_PRIO_TO_WEIGHT');
    }
  });

  it('Fix7: pick_next_eevdf() breaks vd ties by vruntime, as the engine does; conventions say so', () => {
    expect(codeFor('eevdf').code).toMatch(
      /tasks\[i\]\.vd == best->vd && tasks\[i\]\.vruntime < best->vruntime/,
    );
    expect(conventions_en).toContain('EEVDF picks the earlier `vd`, then the smaller `vruntime`');
    expect(conventions_zh).toContain('EEVDF 先比 `vd`');
  });

  it('Fix10 L-linux-cfs-01: conventions say Linux starts a forked task with half a slice', () => {
    expect(conventions_en).toContain('`PLACE_DEADLINE_INITIAL`; the simulator uses the full slice');
    expect(conventions_zh).toContain('（`PLACE_DEADLINE_INITIAL`），模擬器則使用完整的 slice');
  });

  it('Fix10 U04-1: a long slice overshoots its share in a short window, then the shares approach the weights', () => {
    expect(conventions_en).toContain('it is not eligible again until the others catch up');
    expect(conventions_zh).toContain('要等其他任務追上才再度合格');
    const p = PRESETS.find((q) => q.id === 'eevdf-eligible')!;
    const share = (ticks: number) => metrics(simulate({ ...p.input, ticks })).rows[2]!;
    const short = share(24);
    const long = share(40);
    expect(short.actualShare).toBeGreaterThan(2 * short.targetShare);
    expect(long.actualShare - long.targetShare).toBeLessThan(short.actualShare - short.targetShare);
  });

  it('Fix13 L-linux-cfs-01: new tasks are arrivals, and real CFS adds START_DEBIT', () => {
    const p = PRESETS.find((x) => x.id === 'cfs-wakeup')!;
    expect(p.label.en).toBe('CFS late arrival joins at min_vruntime');
    expect(p.label['zh-TW']).toBe('CFS 較晚加入者從 min_vruntime 起算');
    expect(p.input.tasks.some((t) => t.arrival > 0)).toBe(true);
    expect(strings.en['mark.wake']).toBe('Arrival');
    expect(strings['zh-TW']['mark.wake']).toBe('任務到達');
    expect(conventions_en).toContain(
      'A newly forked task starts one `sched_vslice` after `min_vruntime` in real CFS (`START_DEBIT`); the simulator starts it at `min_vruntime`.',
    );
    expect(conventions_zh).toContain(
      '實際的 CFS 讓新 fork 的任務從 `min_vruntime` 再往後一個 `sched_vslice` 起算（`START_DEBIT`）',
    );
    expect(content_zh).not.toContain('對齊就緒佇列');
  });

  it('Fix14 M-linux-cfs-01 (D1): conventions say per-tick re-picking is a simplification of sched_slice', () => {
    expect(conventions_en).not.toContain('always picks the smallest');
    expect(conventions_en).toContain('picks the smallest `vruntime` at every tick');
    expect(conventions_en).toContain(
      'the simulator re-picks the smallest `vruntime` at every 1 ms tick',
    );
    expect(conventions_en).toContain('`sched_slice()`');
    expect(conventions_en).toContain('alternate every few milliseconds, not every tick');
    expect(conventions_zh).toContain('模擬器每個 1 ms tick 都重選 `vruntime` 最小者');
    expect(conventions_zh).toContain('`sched_slice()`');
    expect(conventions_zh).toContain('每幾毫秒交替一次，而不是每個 tick');
  });
});
