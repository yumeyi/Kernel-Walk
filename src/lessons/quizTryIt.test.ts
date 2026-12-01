import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from './types';

const quizzes = import.meta.glob<{ default: QuizQuestion[] }>(
  ['./*/*/quiz.ts', '!./_templates/**'],
  { eager: true },
);
const presets = import.meta.glob<{ PRESETS?: readonly { id: string }[] }>(
  ['./*/*/presets.ts', '!./_templates/**'],
  { eager: true },
);

const cases = Object.entries(quizzes).flatMap(([path, mod]) =>
  mod.default.flatMap((q, i) =>
    q.tryIt ? [{ name: `${path.slice(2, -'/quiz.ts'.length)} Q${i + 1}`, path, q }] : [],
  ),
);

/** "Open this data in the simulator" must load an existing preset, or the button silently does nothing. */
describe('quiz tryIt links', () => {
  it('at least the reference lessons use them', () => {
    expect(cases.length).toBeGreaterThanOrEqual(5);
  });

  it.each(cases)('$name names a preset of its lesson', ({ path, q }) => {
    // Lessons whose presets are scenario tabs (e.g. demand-paging) take `?scenario=<preset id>`.
    const preset = q.tryIt!.preset ?? q.tryIt!.scenario;
    expect(preset, 'tryIt needs a preset (or a scenario that is one)').toBeDefined();
    const ids = presets[path.replace('/quiz.ts', '/presets.ts')]?.PRESETS?.map((p) => p.id) ?? [];
    expect(ids).toContain(preset);
  });
});
