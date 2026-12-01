import { describe, expect, it } from 'vitest';
import * as fix8_model_ts from './model';
import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { code } from './code';

describe('kernel-synchronization lesson text', () => {
  it('Fix8: expand IRQL', () => {
    expect(JSON.stringify(fix8_model_ts)).toContain(
      'A kernel spin lock raises the processor’s interrupt request level (IRQL) to DISPATCH_LEVEL (2),',
    );
    expect(JSON.stringify(fix8_model_ts)).toContain(
      '核心自旋鎖把處理器的 IRQL（interrupt request level，中斷要求層級）提升到 DISPATCH_LEVEL（2），',
    );
  });

  it('Fix10 U05-3: CRITICAL_SECTION can be set to spin; it does not always spin', () => {
    const all = JSON.stringify(fix8_model_ts) + content_en + content_zh;
    expect(all).not.toContain('`CRITICAL_SECTION` spins briefly');
    expect(all).not.toContain('`CRITICAL_SECTION` 先短暫自旋');
    expect(all).not.toContain('`CRITICAL_SECTION` 則先短暫自旋');
    expect(content_en).toContain('a `CRITICAL_SECTION` can be set to spin briefly');
    expect(content_zh).toContain('`CRITICAL_SECTION` 可以設定成先短暫自旋');
  });

  it('Fix13 L-kernel-synchronization-01: preempt_disable is for non-RT kernels; qspinlock head spins on the lock word', () => {
    const model = JSON.stringify(fix8_model_ts);
    expect(content_en).toContain(
      '`spin_lock()` calls `preempt_disable()` first (on kernels without PREEMPT_RT; there `spinlock_t` sleeps and only `raw_spinlock_t` spins).',
    );
    expect(content_zh).toContain(
      '`spin_lock()` 先呼叫 `preempt_disable()`（未啟用 PREEMPT_RT 的核心；在 PREEMPT_RT 下 `spinlock_t` 會睡眠，只有 `raw_spinlock_t` 自旋）。',
    );
    expect(model).toContain(
      'first raises the preemption counter of this CPU (on kernels without PREEMPT_RT)',
    );
    expect(model).toContain('先增加本 CPU 的搶占計數（未啟用 PREEMPT_RT 的核心）');
    expect(model).not.toContain('each spins on its own cache line');
    expect(model).not.toContain('各自在自己的 cache line 上自旋');
    expect(model).toContain(
      'the waiter at the head spins on the lock word and the others each spin on their own per-CPU queue node',
    );
    expect(model).toContain('排在最前面的在鎖字組上自旋，其餘各自在自己的 per-CPU 佇列節點上自旋');
    expect(code.code).not.toContain('own cache line');
  });

  it('Fix14: CRITICAL_SECTION waits on a semaphore (not an event); PREEMPT_RT is stated once', () => {
    const model = JSON.stringify(fix8_model_ts);
    for (const t of [content_en, model]) {
      expect(t).not.toContain('blocks on an event');
      expect(t).toContain('spin briefly before it blocks in the kernel');
    }
    for (const t of [content_zh, model]) {
      expect(t).not.toContain('阻塞在一個事件上');
      expect(t).toContain('先短暫自旋，再進入核心阻塞');
    }
    expect(content_en.match(/only `raw_spinlock_t`/g)).toHaveLength(1);
    expect(content_zh.match(/只有 `raw_spinlock_t`/g)).toHaveLength(1);
  });
});
