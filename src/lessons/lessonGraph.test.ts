import { describe, expect, it } from 'vitest';
import { buildRelations, chapterEdges } from './lessonGraph';
import { LESSON_LINKS, lessonLinksInMdx } from './lessonLinks';
import { CHAPTERS } from './parts';
import { LESSONS, lessonById, type LessonEntry } from './registry';

// Test-only: the raw sources the build-time index is derived from.
const RAW_MDX = import.meta.glob<string>(
  ['./*/*/{content,conventions}.*.mdx', '!./_templates/**'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

function fake(id: string, chapterIndex: number, prerequisites: string[] = []): LessonEntry {
  return {
    meta: { id, prerequisites },
    chapter: CHAPTERS[chapterIndex]!,
  } as unknown as LessonEntry;
}

describe('buildRelations', () => {
  const lessons = [
    fake('a', 0),
    fake('b', 0, ['a']),
    fake('c', 1, ['a', 'b', 'missing', 'c']),
    fake('d', 2),
  ];

  it('derives prerequisites and dependents, ignoring unknown ids and self-references', () => {
    const rel = buildRelations(lessons);
    expect(rel.get('c')!.prerequisites).toEqual(['a', 'b']);
    expect(rel.get('a')!.dependents).toEqual(['b', 'c']);
    expect(rel.get('d')).toEqual({ prerequisites: [], dependents: [], related: [] });
  });

  it('makes prose links symmetric and drops ones already covered by prerequisites', () => {
    const links = new Map([
      ['a', ['d', 'b', 'a', 'nope']],
      ['d', ['c']],
    ]);
    const rel = buildRelations(lessons, links);
    expect(rel.get('a')!.related).toEqual(['d']);
    expect(rel.get('d')!.related).toEqual(['a', 'c']);
    expect(rel.get('b')!.related).toEqual([]);
  });

  it('merges cross-chapter relations into chapter edges', () => {
    const rel = buildRelations(
      lessons,
      new Map([
        ['a', ['d']],
        ['d', ['a', 'c']],
      ]),
    );
    const pre = chapterEdges(lessons, rel, 'prerequisites');
    expect(pre).toEqual([{ from: CHAPTERS[0]!.id, to: CHAPTERS[1]!.id, count: 2 }]);
    const related = chapterEdges(lessons, rel, 'related');
    expect(related).toEqual([
      { from: CHAPTERS[0]!.id, to: CHAPTERS[2]!.id, count: 1 },
      { from: CHAPTERS[1]!.id, to: CHAPTERS[2]!.id, count: 1 },
    ]);
  });
});

describe('real curriculum graph', () => {
  it('every relation points at a built lesson and prerequisites mirror dependents', () => {
    const rel = buildRelations(LESSONS);
    let edges = 0;
    for (const [id, r] of rel) {
      for (const p of r.prerequisites) {
        expect(lessonById(p), p).toBeDefined();
        expect(rel.get(p)!.dependents).toContain(id);
        edges++;
      }
    }
    expect(edges).toBeGreaterThan(100);
    const pre = chapterEdges(LESSONS, rel, 'prerequisites');
    expect(pre.length).toBeGreaterThan(10);
    expect(pre.reduce((s, e) => s + e.count, 0)).toBeLessThan(edges);
  });

  it('extracts LessonLink ids, matching the build-time index for every lesson', () => {
    expect([
      ...lessonLinksInMdx('<LessonLink id="x" /> <LessonLink  id="y">t</LessonLink>'),
    ]).toEqual(['x', 'y']);
    let n = 0;
    for (const l of LESSONS) {
      const expected = new Set<string>();
      for (const locale of ['en', 'zh-TW']) {
        for (const name of ['content', 'conventions']) {
          const src = RAW_MDX[`.${l.dir.slice(1)}/${name}.${locale}.mdx`] ?? '';
          for (const id of lessonLinksInMdx(src)) expected.add(id);
        }
      }
      expect([...(LESSON_LINKS.get(l.meta.id) ?? [])].sort(), l.meta.id).toEqual(
        [...expected].sort(),
      );
      for (const t of expected) expect(lessonById(t), `${l.meta.id} → ${t}`).toBeDefined();
      n += expected.size;
    }
    expect(n).toBeGreaterThan(100);
  });
});
