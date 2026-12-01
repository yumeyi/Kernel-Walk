import { describe, expect, it } from 'vitest';
import meta from './meta';

describe('bounded-buffer lesson text', () => {
  it('Fix14 L-bounded-buffer-01: the OSTEP reference for the semaphore solution is §31.4', () => {
    expect(meta.references[1]).toBe(
      'Arpaci-Dusseau — Operating Systems: Three Easy Pieces, ch. 31 (Semaphores), §31.4 (The Producer/Consumer (Bounded Buffer) Problem)',
    );
    // the condition-variable version stays as further reading, after the semaphore chapter
    expect(meta.references.findIndex((r) => r.includes('§30.2'))).toBe(2);
  });
});
