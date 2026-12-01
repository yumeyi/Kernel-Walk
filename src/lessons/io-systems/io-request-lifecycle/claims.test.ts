import { describe, expect, it } from 'vitest';
import { quoted } from '../../_claims';
import { simulate } from './engine';

describe('io-request-lifecycle: the Try this steps match the engine', () => {
  it('cache miss: step 5 blocks P1 and runs P2 in user mode; step 6 is DMA → RAM while P2 keeps running', () => {
    quoted('io-systems/io-request-lifecycle/content.en.mdx', 'step 5');
    quoted('io-systems/io-request-lifecycle/content.en.mdx', 'step 6');
    quoted('io-systems/io-request-lifecycle/content.zh-TW.mdx', '第 5 步');
    quoted('io-systems/io-request-lifecycle/content.zh-TW.mdx', '第 6 步');
    const trace = simulate('dma-miss').map((s) => s.state);
    const step5 = trace[4]!;
    expect([step5.p1State, step5.p2State, step5.cpuContext, step5.cpuMode]).toEqual([
      'blocked',
      'running',
      'p2-user',
      'user',
    ]);
    const step6 = trace[5]!;
    expect([step6.activeArrow, step6.dmaState]).toEqual(['dma-ram', 'active']);
    // the transfer bypasses the CPU: P2 is still the one running, in user mode
    expect([step6.p2State, step6.cpuContext]).toEqual(['running', 'p2-user']);
    expect(trace.slice(0, 5).every((s) => s.dmaState === 'idle')).toBe(true);
  });
});
