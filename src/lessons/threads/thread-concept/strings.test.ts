import { describe, expect, it } from 'vitest';
import { strings } from './strings';

describe('thread-concept zh terms', () => {
  it('the heap box uses the term heap, kept in English (L-threads-10)', () => {
    expect(strings['zh-TW']['short.heap']).toBe('Heap');
  });
});
