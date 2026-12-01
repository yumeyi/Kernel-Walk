import { describe, expect, it } from 'vitest';
import { verify } from '../software-mutual-exclusion/engine';
import { strings as sme } from '../software-mutual-exclusion/strings';
import en from './content.en.mdx?raw';
import zh from './content.zh-TW.mdx?raw';

const tip = (mdx: string) => /<Note kind="tip"[^>]*>([\s\S]*?)<\/Note>/.exec(mdx)![1]!;

describe('critical-section “Try this”', () => {
  // L-synchronization-01: the tip sent learners to Peterson, which has no counterexample
  it('points at an algorithm whose Verifier has a counterexample to show', () => {
    expect(verify('peterson').progress).toBeNull();
    expect(verify('turn').progress).not.toBeNull();
    expect(tip(en)).toContain(sme.en['algo.turn']);
    expect(tip(zh)).toContain(sme['zh-TW']['algo.turn']);
  });
  it('Fix9: RCU is expanded at its first use', () => {
    expect(en).toContain('read-copy-update');
    expect(zh).toContain('<Term id="rcu" first />');
  });
});

describe('critical-section “On real systems”', () => {
  it('Fix10 L-critical-section-01: the Linux preemption models are dated (lazy 6.13; full/lazy only since 7.0)', () => {
    expect(en).toContain('lazy preemption (`PREEMPT_LAZY`, since 6.13)');
    expect(en).toContain(
      'since 7.0, x86, arm64 and the other architectures that support lazy offer only full and lazy',
    );
    expect(zh).toContain('lazy 搶占（`PREEMPT_LAZY`，6.13 起）');
    expect(zh).toContain('7.0 起，x86、arm64 等支援 lazy 的架構只剩 full 與 lazy 兩種');
  });

  it('Fix14 L-critical-section-01: an interrupt is the only way in only if the section does not block', () => {
    expect(en).toContain('unless the section itself blocks (a page fault, I/O, sleeping)');
    expect(zh).toContain('除非臨界區自己阻塞（page fault、等待 I/O、睡眠）');
  });
});
