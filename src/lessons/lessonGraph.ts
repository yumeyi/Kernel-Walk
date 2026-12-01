import type { ChapterId } from './parts';
import type { LessonEntry } from './registry';

export interface LessonRelations {
  /** Built lessons listed in `meta.prerequisites` (upstream). */
  prerequisites: string[];
  /** Built lessons that list this one as a prerequisite (downstream). */
  dependents: string[];
  /**
   * Lessons whose prose links to this one or that this one's prose links to (`<LessonLink>`),
   * excluding self and anything already a prerequisite or dependent (the stronger relation wins).
   */
  related: string[];
}

export interface ChapterEdge {
  /** For prerequisite edges: the chapter holding the prerequisite. For related edges: the lower chapter number. */
  from: ChapterId;
  to: ChapterId;
  /** Number of lesson-level relations merged into this edge. */
  count: number;
}

/**
 * Relation index for every lesson. `links` maps a lesson id to the lesson ids its prose links to;
 * pass an empty map until it has loaded (the related lists are then empty).
 * Lists keep catalog order so the UI is deterministic.
 */
export function buildRelations(
  lessons: readonly LessonEntry[],
  links: ReadonlyMap<string, readonly string[]> = new Map(),
): Map<string, LessonRelations> {
  const index = new Map(lessons.map((l, i) => [l.meta.id, i]));
  const sets = new Map(
    lessons.map((l) => [
      l.meta.id,
      { pre: new Set<string>(), dep: new Set<string>(), rel: new Set<string>() },
    ]),
  );
  for (const l of lessons) {
    for (const p of l.meta.prerequisites) {
      if (!index.has(p) || p === l.meta.id) continue;
      sets.get(l.meta.id)!.pre.add(p);
      sets.get(p)!.dep.add(l.meta.id);
    }
  }
  for (const [from, targets] of links) {
    if (!index.has(from)) continue;
    for (const to of targets) {
      if (!index.has(to) || to === from) continue;
      sets.get(from)!.rel.add(to);
      sets.get(to)!.rel.add(from);
    }
  }
  const byCatalog = (ids: Iterable<string>) =>
    [...ids].sort((a, b) => index.get(a)! - index.get(b)!);
  const out = new Map<string, LessonRelations>();
  for (const [id, s] of sets) {
    out.set(id, {
      prerequisites: byCatalog(s.pre),
      dependents: byCatalog(s.dep),
      related: byCatalog([...s.rel].filter((x) => !s.pre.has(x) && !s.dep.has(x))),
    });
  }
  return out;
}

/**
 * Merge lesson relations that cross chapter boundaries into chapter-level edges.
 * `prerequisites` edges are directed (prerequisite chapter → dependent chapter);
 * `related` edges are undirected and stored once per chapter pair.
 */
export function chapterEdges(
  lessons: readonly LessonEntry[],
  relations: ReadonlyMap<string, LessonRelations>,
  kind: 'prerequisites' | 'related',
): ChapterEdge[] {
  const chapterOf = new Map(lessons.map((l) => [l.meta.id, l.chapter]));
  const counts = new Map<string, ChapterEdge>();
  for (const l of lessons) {
    for (const other of relations.get(l.meta.id)?.[kind] ?? []) {
      const oc = chapterOf.get(other);
      if (!oc || oc.id === l.chapter.id) continue;
      let from = oc;
      let to = l.chapter;
      if (kind === 'related') {
        // Each undirected pair appears from both ends; count it once.
        if (l.chapter.number > oc.number) continue;
        from = l.chapter;
        to = oc;
      }
      const key = `${from.id}>${to.id}`;
      const e = counts.get(key) ?? { from: from.id, to: to.id, count: 0 };
      e.count++;
      counts.set(key, e);
    }
  }
  const num = new Map(lessons.map((l) => [l.chapter.id, l.chapter.number]));
  return [...counts.values()].sort(
    (a, b) => num.get(a.from)! - num.get(b.from)! || num.get(a.to)! - num.get(b.to)!,
  );
}
