import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './parts';
import { LESSONS } from './registry';

const zhMdx = import.meta.glob<string>(
  ['./*/*/{content,conventions}.zh-TW.mdx', '!./_templates/**'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);

/** zh-TW link texts that name the wrong concept: swapping is 交換, page replacement is 置換. */
const FORBIDDEN: Record<string, RegExp> = {
  swapping: /置換/,
  'page-replacement': /交換/,
  'swap-space': /置換/,
};

const zhLessonSources = import.meta.glob<string>(
  ['./*/*/*.{ts,tsx}', '!./_templates/**', '!./**/*.test.*'],
  { query: '?raw', import: 'default', eager: true },
);

describe('zh-TW LessonLink texts', () => {
  const links = Object.entries(zhMdx).flatMap(([path, text]) =>
    [...text.matchAll(/<LessonLink id="([^"]+)">([^<]+)<\/LessonLink>/g)].map((m) => ({
      path,
      id: m[1] ?? '',
      label: m[2] ?? '',
    })),
  );

  it.each(Object.keys(FORBIDDEN))('links to %s do not use the other concept’s term', (id) => {
    const bad = links.filter((l) => l.id === id && FORBIDDEN[id]!.test(l.label));
    expect(bad).toEqual([]);
  });
});

const zhTs = import.meta.glob<string>(['./*/*/{quiz,strings,model}.ts', '!./_templates/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** The zh-TW title without its English gloss: 「交換（Swapping）」 → 「交換」. */
const titleHead = (title: string) => title.replace(/（[^）]*）$/, '');

/** Full title heads and their short form before 「：」 (「檔案系統效能：快取」 → 「檔案系統效能」). */
const zhTitles = new Map(
  LESSONS.flatMap((l) => {
    const head = titleHead(l.meta.title['zh-TW']);
    return [
      [head, l.meta.id],
      [head.split('：')[0]!, l.meta.id],
    ] as const;
  }),
);
const chapterTitles = new Set(CHAPTERS.map((c) => c.title['zh-TW']));

/** All raw sources of a lesson directory, for references to its own UI labels (presets, tabs). */
const sourcesOf = (dir: string) =>
  Object.entries(zhLessonSources)
    .filter(([path]) => path.startsWith(`${dir}/`))
    .map(([, text]) => text)
    .join('\n');

describe('zh-TW plain-text cross-references', () => {
  // Quiz explanations and strings point to other lessons in plain text (「見「交換」」). The MDX
  // checks above only see <LessonLink>; L-processes-06 was a quiz that still said 「見「置換」」.
  const refs = Object.entries(zhTs).flatMap(([path, text]) =>
    // one level of nested quotes: 見「作業系統服務與「機制／政策」分離」
    [...text.matchAll(/見「((?:[^「」]|「[^「」]*」)+)」/g)].map((m) => ({
      path,
      label: m[1] ?? '',
    })),
  );

  it('found the references it checks', () => {
    expect(refs.length).toBeGreaterThan(10);
  });

  it.each(Object.keys(FORBIDDEN))(
    'a plain-text reference to %s does not use the other concept’s term',
    (id) => {
      const bad = refs.filter(
        (r) =>
          FORBIDDEN[id]!.test(r.label) && zhTitles.get(r.label) !== id && !zhTitles.has(r.label),
      );
      expect(bad).toEqual([]);
    },
  );

  it('every 見「…」 names a lesson, a chapter or a label of the same lesson', () => {
    const bad = refs
      .filter((r) => {
        if (zhTitles.has(r.label) || chapterTitles.has(r.label)) return false;
        const dir = r.path.replace(/\/[^/]+$/, '');
        // The label must also appear outside this reference (a preset, tab or panel name).
        return sourcesOf(dir).split(`「${r.label}」`).join('').indexOf(r.label) < 0;
      })
      .map((r) => `${r.path.slice(2)}: ${r.label}`);
    expect(bad).toEqual([]);
  });
});
