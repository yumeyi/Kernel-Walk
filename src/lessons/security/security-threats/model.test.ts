import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

// Fix4 L-security-11: the zh "typical defenses" of the program box added 「（本章後面）」, which
// the en text does not have.
describe('security-threats explorer text', () => {
  it('zh adds no chapter pointer the en text lacks', () => {
    for (const i of ITEMS)
      for (const f of [i.a, i.b, i.c])
        if (f['zh-TW'].includes('本章')) expect(f.en, i.id).toMatch(/this chapter/);
  });
});
