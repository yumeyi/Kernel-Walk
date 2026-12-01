import { describe, expect, it } from 'vitest';

const conventions = import.meta.glob<string>(['./*/*/conventions.*.mdx', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** The Conventions tab is read on its own (CONTENT_GUIDE §1): nothing is "below" it. */
describe('conventions tabs stand alone', () => {
  it.each(Object.keys(conventions))('%s does not point below or above itself', (path) => {
    expect(conventions[path]).not.toMatch(
      /\b(see|shown) (below|above)\b|見下[方文]?[）)：，。]|見上[方文]?[）)：，。]/i,
    );
  });
});

/** Fix6: the tab is for learners, so it names things as the UI does, not by code identifiers. */
describe('conventions tabs use UI names', () => {
  // Real API names such as `O_NONBLOCK` or `fork()` are fine; simulator variables are camelCase.
  it.each(Object.keys(conventions))('%s has no camelCase identifiers', (path) => {
    expect(conventions[path]).not.toMatch(/`[a-z]+[A-Z][A-Za-z]*(\(\))?`/);
  });

  // Fix7: a value or comparison inside the backticks (`indexFanout = 8`, `double.totalTime <= …`)
  // hid the identifier from the check above.
  it.each(Object.keys(conventions))('%s has no camelCase identifier inside a code span', (path) => {
    expect(conventions[path]).not.toMatch(/`[^`\n]*\b[a-z]+[A-Z][A-Za-z]*\b[^`\n]*`/);
  });
});
