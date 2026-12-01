import { describe, expect, it } from 'vitest';
import { buildLearningPath } from './learningPath';
import { LESSONS } from './registry';

describe('buildLearningPath', () => {
  it('lists every lesson once with prerequisites before dependents', () => {
    const path = buildLearningPath(LESSONS);
    expect(path).toHaveLength(LESSONS.length);
    const pos = new Map(path.map((s, i) => [s.lesson.meta.id, i]));
    expect(pos.size).toBe(LESSONS.length);
    for (const s of path) {
      for (const p of s.prerequisites)
        expect(pos.get(p)!, `${p} before ${s.lesson.meta.id}`).toBeLessThan(
          pos.get(s.lesson.meta.id)!,
        );
      for (const p of s.prerequisites) expect(s.depth).toBeGreaterThan(path[pos.get(p)!]!.depth);
    }
  });

  it('is deterministic', () => {
    const ids = (p: ReturnType<typeof buildLearningPath>) => p.map((s) => s.lesson.meta.id);
    expect(ids(buildLearningPath(LESSONS))).toEqual(ids(buildLearningPath(LESSONS)));
  });

  it('restricts to the target and its transitive prerequisites, target last', () => {
    const target = LESSONS.find((l) =>
      l.meta.prerequisites.some((p) => LESSONS.some((x) => x.meta.id === p)),
    )!;
    const path = buildLearningPath(LESSONS, target.meta.id);
    expect(path.at(-1)!.lesson.meta.id).toBe(target.meta.id);
    const ids = new Set(path.map((s) => s.lesson.meta.id));
    for (const s of path) for (const p of s.prerequisites) expect(ids.has(p)).toBe(true);
    expect(path.length).toBeLessThan(LESSONS.length);
  });

  it('returns nothing for an unknown target', () => {
    expect(buildLearningPath(LESSONS, 'no-such-lesson')).toEqual([]);
  });
});
