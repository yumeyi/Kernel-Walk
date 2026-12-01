import { describe, expect, it } from 'vitest';
import { strings } from './strings';
import { strings as journaling } from '../journaling/strings';

describe('fs-case-studies comparison table', () => {
  it('the first column is the aspect compared, named as in journaling (Fix4 L-fs-implementation-34)', () => {
    for (const loc of ['en', 'zh-TW'] as const)
      expect(strings[loc]['cmp.aspect']).toBe(journaling[loc]['cmp.aspect']);
  });
});
