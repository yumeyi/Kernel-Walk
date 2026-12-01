import links from 'virtual:lesson-links';

/**
 * lesson id → lesson ids its prose links to via `<LessonLink>` (union of both locales).
 * Built at compile time by the `lesson-links` plugin in vite.config.ts.
 */
export const LESSON_LINKS: ReadonlyMap<string, readonly string[]> = new Map(Object.entries(links));

const LINK_RE = /<LessonLink\s[^>]*?id="([^"]+)"/g;

/** Lesson ids referenced by `<LessonLink id="..." />` in a piece of MDX source. */
export function lessonLinksInMdx(source: string): Set<string> {
  const ids = new Set<string>();
  for (const m of source.matchAll(LINK_RE)) ids.add(m[1]!);
  return ids;
}
