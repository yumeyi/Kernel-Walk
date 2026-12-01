import { describe, expect, it } from 'vitest';
import type { Localized } from '@/i18n/locales';
import type { QuizQuestion } from './types';

const quizzes = import.meta.glob<{ default: QuizQuestion[] }>(
  ['./*/*/quiz.ts', '!./_templates/**'],
  {
    eager: true,
  },
);

type Choice = Extract<QuizQuestion, { kind: 'choice' }>;
const LOCALES = ['en', 'zh-TW'] as const;

const choices: { id: string; q: Choice }[] = Object.entries(quizzes).flatMap(([path, mod]) =>
  mod.default.flatMap((q, i) =>
    q.kind === 'choice' ? [{ id: `${path.slice(2, -'/quiz.ts'.length)} Q${i + 1}`, q }] : [],
  ),
);

const len = (s: Localized, locale: (typeof LOCALES)[number]) => s[locale].length;

/**
 * Option shuffling hides the answer's position, but not its length: when the correct option is the
 * only long, carefully qualified one, learners can pick it without knowing the material. Distractors
 * must be plausible misconceptions of comparable length.
 */
describe('quiz option balance', () => {
  // The correct option may not be much longer than the longest distractor.
  const MAX_RATIO = 1.3;
  // With 2–4 options a random layout makes the correct option the longest 25–50% of the time.
  const MAX_LONGEST_SHARE = 0.4;

  it.each(LOCALES)('no correct option is a length outlier (%s)', (locale) => {
    const outliers = choices
      .filter(({ q }) => {
        const correct = len(q.options[q.answer]!, locale);
        const longestWrong = Math.max(
          ...q.options.filter((_, j) => j !== q.answer).map((o) => len(o, locale)),
        );
        return correct > MAX_RATIO * longestWrong;
      })
      .map(({ id }) => id);
    expect(outliers).toEqual([]);
  });

  it.each(LOCALES)('the correct option is not usually the longest (%s)', (locale) => {
    const longest = choices.filter(({ q }) => {
      const correct = len(q.options[q.answer]!, locale);
      return q.options.every((o, j) => j === q.answer || len(o, locale) < correct);
    }).length;
    expect(longest / choices.length).toBeLessThanOrEqual(MAX_LONGEST_SHARE);
  });

  it('quiz text uses the labels shown in the UI, not simulator variable names', () => {
    const offenders = Object.entries(quizzes).flatMap(([path, mod]) =>
      mod.default.flatMap((q) => {
        const texts = [q.prompt, q.explanation, ...(q.kind === 'choice' ? q.options : [])];
        return texts
          .flatMap((t) => [t.en, t['zh-TW']])
          .filter((t) => /`[a-z]+[A-Z]\w*/.test(t))
          .map((t) => `${path}: ${t}`);
      }),
    );
    expect(offenders).toEqual([]);
  });

  // CONTENT_GUIDE §2: the English gloss goes in the prompt or explanation, never in an option —
  // a gloss on one option only gives the answer away. English the en option has too is not a gloss.
  it('zh-TW options carry no English gloss the en option lacks', () => {
    const glossed = choices.flatMap(({ id, q }) =>
      q.options.flatMap((o) =>
        [...o['zh-TW'].matchAll(/（([A-Za-z][A-Za-z -]*)）/g)]
          // acronyms such as 循環排程（RR） are part of the term (CONTENT_GUIDE §2)
          .filter((m) => /[a-z]/.test(m[1]!))
          .filter((m) => !o.en.toLowerCase().includes(m[1]!.toLowerCase()))
          .map((m) => `${id}: ${o['zh-TW']} (${m[1]})`),
      ),
    );
    expect(glossed).toEqual([]);
  });
});
