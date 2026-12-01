import { describe, expect, it } from 'vitest';
import { ITEMS } from './model';

describe('computing-environments explorer model', () => {
  it('every "Trade-off" names what you gain and what it costs', () => {
    for (const item of ITEMS) {
      expect(item.tradeoff.en, item.id).toMatch(
        /\b(but|versus|in exchange|at the cost|is bought)\b/,
      );
      expect(item.tradeoff['zh-TW'], item.id).toMatch(/但|對上|代價|換來/);
    }
  });
});
