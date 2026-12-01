import conventions_en from './conventions.en.mdx?raw';
import conventions_zh from './conventions.zh-TW.mdx?raw';
import { costs } from './engine';
import quiz from './quiz';
import { strings } from './strings';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import content_en from './content.en.mdx?raw';

describe('mutex-spinlock lesson text', () => {
  it('Fix5: en no longer renders “mutex (mutex)”', () => {
    expect(content_en).toContain('**<Term id="mutex" />**');
    expect(content_en).not.toContain('**mutex** (<Term id="mutex" />)');
  });

  it('Fix5: 阻塞 as a verb is glossed block, not blocking', () => {
    expect(content_zh).toContain('設定成先自旋一小段時間才阻塞（block）。<Less');
    expect(content_zh).not.toContain('設定成先自旋一小段時間才阻塞（blocking）。<Less');
  });

  it('Fix7: the hybrid formula compares the spin cost, which is not the raw wait when the holder is preempted', () => {
    expect(strings.en['formula.hybrid']).toContain('spin cost if ≤ 2c');
    expect(strings['zh-TW']['formula.hybrid']).toContain('自旋成本 ≤ 2c');
  });
  it('Fix9: conventions say spin-then-block does not check whether the holder runs', () => {
    const c = costs({ waitUs: 1, switchUs: 2, holderRunning: false });
    expect(c.hybrid).toBe(4 * 2); // spins 2c, then sleeps for 2c
    expect(conventions_en).toContain('does not check whether the holder is running');
    expect(conventions_zh).toContain('不檢查持有者是否在執行');
  });

  it('Fix10 U05-3: CRITICAL_SECTION spins only when a spin count is set', () => {
    expect(content_en).toContain(
      '`CRITICAL_SECTION` can also be set, with `InitializeCriticalSectionAndSpinCount`, to spin briefly',
    );
    expect(content_zh).toContain(
      '`CRITICAL_SECTION` 也可以用 `InitializeCriticalSectionAndSpinCount` 設定成先自旋',
    );
  });

  it('Fix13 L-mutex-spinlock-01: spinlock_t disabling preemption excludes PREEMPT_RT', () => {
    expect(content_en).toContain(
      '`spinlock_t` disables preemption while held (on `PREEMPT_RT` kernels it becomes a sleeping, priority-inheriting lock; only `raw_spinlock_t` still spins)',
    );
    expect(content_zh).toContain(
      '`spinlock_t` 持有期間會關閉搶占（`PREEMPT_RT` 核心上它會變成可睡眠、會繼承優先權的鎖，只有 `raw_spinlock_t` 仍會自旋）',
    );
  });

  it('Fix14 L-mutex-spinlock-01: every wait above 2c is a worst case, not only one just above it', () => {
    expect(costs({ waitUs: 300, switchUs: 3, holderRunning: true }).hybridRatio).toBe(2);
    expect(costs({ waitUs: 6.1, switchUs: 3, holderRunning: true }).hybridRatio).toBe(2);
    const text = [content_en, content_zh, JSON.stringify(quiz)].join('\n');
    expect(text).not.toContain('just above the threshold');
    expect(text).not.toContain('剛好超過門檻');
    expect(content_en).toContain('The worst case is any wait longer than the threshold');
    expect(content_zh).toContain('只要等待超過門檻就是最壞情況');
  });
});
