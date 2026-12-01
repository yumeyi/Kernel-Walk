import index from 'virtual:term-index';
import { LESSONS } from './registry';

const TERM_RE = /<Term\s[^>]*?id="([^"]+)"/g;

/** Extract the glossary ids a piece of MDX source refers to via `<Term id="..." />`. */
export function termIdsInMdx(source: string): Set<string> {
  const ids = new Set<string>();
  for (const m of source.matchAll(TERM_RE)) ids.add(m[1]!);
  return ids;
}

const courseOrder = new Map(LESSONS.map((l, i) => [l.meta.id, i]));
const rank = (id: string) => courseOrder.get(id) ?? Number.MAX_SAFE_INTEGER;

/**
 * term id → ids of lessons whose prose (either locale) uses it, in course order.
 * Built at compile time by the `term-index` plugin in vite.config.ts.
 */
export const TERM_INDEX: ReadonlyMap<string, readonly string[]> = new Map(
  Object.entries(index).map(([term, lessons]) => [
    term,
    [...lessons].sort((a, b) => rank(a) - rank(b)),
  ]),
);
