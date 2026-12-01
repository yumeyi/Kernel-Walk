import content_en from './content.en.mdx?raw';
import content_zh from './content.zh-TW.mdx?raw';
import { describe, expect, it } from 'vitest';
import meta from './meta';
import quiz from './quiz?raw';

describe('barrier lesson text', () => {
  it('Fix5: Q1 glosses 屏障 with barrier', () => {
    expect(quiz).toContain('屏障（barrier）');
    expect(quiz).not.toContain('屏障（屏障）');
  });

  it('Fix5: say why resetting count before the broadcast deadlocks', () => {
    expect(content_en).toContain('sees `0 < N`');
  });

  it('Fix6: Downey sections match the current edition (§3.2 is Sync.py)', () => {
    expect(meta.references).toContain(
      'Downey — The Little Book of Semaphores (2nd ed., v2.2.2), §3.6 (Barrier) and §3.7 (Reusable barrier)',
    );
  });

  it('Fix10 L-barrier-01: Q3 gives the same reason as the content (the woken sleeper sleeps again)', () => {
    expect(quiz).toContain('a woken sleeper rechecks `count < N`, sees 0 and sleeps again');
    expect(quiz).toContain('被喚醒的睡眠者重新檢查 `count < N`，看到 0 又回去睡');
    expect(quiz).not.toContain('a fast thread could re-enter');
  });

  it('Fix13 L-barrier-01: PTHREAD_BARRIER_SERIAL_THREAD goes to an unspecified thread', () => {
    expect(content_en).toContain(
      '`pthread_barrier_wait` returns `PTHREAD_BARRIER_SERIAL_THREAD` in exactly one, unspecified thread',
    );
    expect(content_zh).toContain('回傳 `PTHREAD_BARRIER_SERIAL_THREAD`，但不指定是哪一個');
    expect(content_zh).not.toContain('會在恰好一個執行緒回傳特殊值，就像');
  });
});
