import { describe, expect, it } from 'vitest';
import quiz from './quiz';

describe('thread-concept quiz text', () => {
  it('Fix10 L-order-01: the TLB explanation points back to the context-switch lesson', () => {
    const q = JSON.stringify(quiz);
    expect(q).toContain('flushes the TLB (translation look-aside buffer)');
    expect(q).toContain('(see “The PCB and the Context Switch”)');
    expect(q).toContain('（見「PCB 與 context switch」）');
  });

  it('Fix14 L-X3-03: a process switch flushes the TLB only without ASIDs/PCIDs', () => {
    const q = JSON.stringify(quiz);
    expect(q).not.toContain('loses TLB (translation look-aside buffer) and cache warmth');
    expect(q).toContain('without address-space tags, flushes the TLB');
    expect(q).toContain(
      'ASIDs (address-space identifiers) or x86’s PCIDs (process-context identifiers)',
    );
    expect(q).not.toContain('與快取的內容也會失去效用');
    expect(q).toContain('沒有位址空間標記時會清空 TLB');
  });
});
