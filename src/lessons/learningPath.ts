import type { LessonEntry } from './registry';

export interface PathStep {
  lesson: LessonEntry;
  /** Longest prerequisite chain below this lesson (0 = no built prerequisites). */
  depth: number;
  /** Prerequisite lesson ids that exist (planned-but-unbuilt ones are ignored). */
  prerequisites: string[];
}

/**
 * Suggested reading order: a topological sort of the prerequisite DAG.
 * Ties keep catalog order (the input order), so the result is deterministic and
 * close to the textbook sequence. Unknown prerequisite ids are ignored.
 * With `targetId`, only that lesson and its transitive prerequisites are returned.
 */
export function buildLearningPath(lessons: readonly LessonEntry[], targetId?: string): PathStep[] {
  const byId = new Map(lessons.map((l) => [l.meta.id, l]));
  const prereqs = (l: LessonEntry) => l.meta.prerequisites.filter((p) => byId.has(p));

  let wanted: Set<string> | null = null;
  if (targetId !== undefined) {
    wanted = new Set();
    const stack = byId.has(targetId) ? [targetId] : [];
    while (stack.length) {
      const id = stack.pop()!;
      if (wanted.has(id)) continue;
      wanted.add(id);
      stack.push(...prereqs(byId.get(id)!));
    }
  }

  const depth = new Map<string, number>();
  const visiting = new Set<string>();
  const depthOf = (id: string): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    // Cycles are rejected by registry.test.ts; guard anyway so the UI can never hang.
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const ps = prereqs(byId.get(id)!);
    const d = ps.length === 0 ? 0 : 1 + Math.max(...ps.map(depthOf));
    visiting.delete(id);
    depth.set(id, d);
    return d;
  };

  const order: PathStep[] = [];
  const emitted = new Set<string>();
  const emit = (l: LessonEntry) => {
    if (emitted.has(l.meta.id) || (wanted && !wanted.has(l.meta.id))) return;
    emitted.add(l.meta.id);
    // Depth-first so each lesson appears right after its last-needed prerequisite.
    for (const p of prereqs(l)) emit(byId.get(p)!);
    order.push({ lesson: l, depth: depthOf(l.meta.id), prerequisites: prereqs(l) });
  };
  for (const l of lessons) emit(l);
  return order;
}
