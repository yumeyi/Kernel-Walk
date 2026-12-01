import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

// Fix4 L-protection-10: the "What it is" column of "Why separate them?" described the consequence
// of not separating, not what the separation is.
describe('protection-principles explorer columns', () => {
  it('"Why separate them?" says what the separation is first', () => {
    const why = ITEMS.find((i) => i.id === 'separation')!;
    expect(why.a.en).toMatch(/^A design rule/);
    expect(why.a['zh-TW']).toMatch(/^一條設計原則/);
  });
});
