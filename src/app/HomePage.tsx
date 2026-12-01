import { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { Icon } from '@/components/Icon';
import { chapterById, CHAPTERS, PARTS } from '@/lessons/parts';
import { LESSONS, lessonById, lessonPath, type LessonEntry } from '@/lessons/registry';
import type { LessonLevel, LessonType } from '@/lessons/types';
import { LevelBadge, TypeBadge } from './Badges';
import { usePageMeta } from './usePageMeta';
import { useSearchText } from './useSearchText';
import { loadProgress, resetProgress } from './progress';
import { ProgressSummary } from './ProgressSummary';

const CourseMapView = lazy(() => import('./map/CourseMapView'));

/** Scroll a heading below the sticky header, smoothly unless the user prefers reduced motion. */
function scrollToHeading(id: string) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}

const TYPES: LessonType[] = ['sim', 'step', 'explorer', 'calc'];
const LEVELS: LessonLevel[] = [1, 2, 3];

export function HomePage() {
  const { t, tl, locale } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showPlanned, setShowPlanned] = useState(false);

  const query = searchParams.get('q') ?? '';
  const rawType = searchParams.get('type');
  const type: LessonType | 'all' =
    rawType && (TYPES as readonly string[]).includes(rawType) ? (rawType as LessonType) : 'all';
  const rawLevel = Number(searchParams.get('level'));
  const level: LessonLevel | 'all' =
    rawLevel === 1 || rawLevel === 2 || rawLevel === 3 ? rawLevel : 'all';
  const rawChapter = searchParams.get('chapter') ?? '';
  const mapView = searchParams.get('view') === 'map';
  const activeChapter = !mapView && rawChapter ? chapterById(rawChapter) : undefined;

  const [progress, setProgress] = useState(loadProgress);
  const visitedSet = useMemo(() => new Set(progress.visited), [progress.visited]);
  const passedSet = useMemo(() => new Set(progress.quizPassed), [progress.quizPassed]);
  const lastEntry = progress.last ? lessonById(progress.last) : undefined;
  // 152 lesson cards make a very long page: chapters start folded, except the one being studied.
  const [openChapters, setOpenChapters] = useState<ReadonlySet<string>>(
    () => new Set([lastEntry?.chapter.id ?? LESSONS[0]?.chapter.id ?? '']),
  );
  const toggleChapter = (id: string) =>
    setOpenChapters((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const setParam = (key: string, value: string | null) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (!value) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: true },
    );
  };

  const [queryText, setQueryText] = useSearchText(query, (v) => setParam('q', v || null));

  const setView = (next: 'list' | 'map') =>
    setSearchParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (next === 'map') {
          p.set('view', 'map');
          // Carry a chapter filter over as the map selection.
          const ch = p.get('chapter');
          p.delete('chapter');
          if (ch && chapterById(ch)) p.set('focus', `ch:${ch}`);
        } else {
          // Turn the map selection back into a chapter filter (a lesson selects its chapter).
          const focus = p.get('focus') ?? '';
          const ch = focus.startsWith('ch:')
            ? focus.slice(3)
            : !focus.includes(':')
              ? lessonById(focus)?.meta.chapter
              : undefined;
          p.delete('view');
          p.delete('focus');
          p.delete('related');
          if (ch && chapterById(ch)) p.set('chapter', ch);
        }
        return p;
      },
      { replace: true },
    );

  usePageMeta(`${t('app.title')} · ${t('app.tagline')}`, t('app.intro'));

  const q = queryText.trim().toLowerCase();
  const filtering = q !== '' || type !== 'all' || level !== 'all' || activeChapter !== undefined;
  /** Search/type/level matches (the chapter filter only applies to the list). */
  const matching = useMemo(() => {
    return LESSONS.filter((l) => {
      if (type !== 'all' && l.meta.type !== type) return false;
      if (level !== 'all' && l.meta.level !== level) return false;
      if (!q) return true;
      const hay = [
        l.meta.title.en,
        l.meta.title['zh-TW'],
        l.meta.summary.en,
        l.meta.summary['zh-TW'],
        l.chapter.title.en,
        l.chapter.title['zh-TW'],
        l.chapter.part.title.en,
        l.chapter.part.title['zh-TW'],
        ...l.meta.tags,
        l.meta.id,
        l.number,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [q, type, level]);
  const visible = useMemo(
    () => (activeChapter ? matching.filter((l) => l.chapter.id === activeChapter.id) : matching),
    [matching, activeChapter],
  );
  const matchingIds = useMemo(() => new Set(matching.map((l) => l.meta.id)), [matching]);

  const emptyChapters = useMemo(
    () => CHAPTERS.filter((c) => !LESSONS.some((l) => l.chapter.id === c.id)).length,
    [],
  );

  const visibleParts = useMemo(() => {
    const hideEmpty = filtering || !showPlanned;
    return PARTS.map((part, pi) => {
      const chapters = CHAPTERS.filter((c) => c.part.id === part.id).filter(
        (c) => !activeChapter || c.id === activeChapter.id,
      );
      const shown = chapters.map((c) => ({
        c,
        lessons: visible.filter((l) => l.chapter.id === c.id),
      }));
      return { part, index: pi, shown };
    }).filter(({ shown }) => !hideEmpty || shown.some((s) => s.lessons.length > 0));
  }, [filtering, showPlanned, activeChapter, visible]);

  return (
    <div>
      <section className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t('app.tagline')}</h1>
        <p className="mt-3 text-base leading-7 text-muted">{t('app.intro')}</p>
        <ProgressSummary
          visited={progress.visited.filter((id) => LESSONS.some((l) => l.meta.id === id)).length}
          passed={progress.quizPassed.filter((id) => LESSONS.some((l) => l.meta.id === id)).length}
          total={LESSONS.length}
          onReset={() => setProgress(resetProgress())}
        />
        <ContinuePanel last={lastEntry} visited={visitedSet} />
      </section>

      <div className="mb-6 flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('home.view.label')}>
          {(['list', 'map'] as const).map((v) => {
            const on = (v === 'map') === mapView;
            return (
              <button
                key={v}
                type="button"
                className={`btn py-1 text-sm ${on ? 'border-accent text-accent' : ''}`}
                aria-pressed={on}
                onClick={() => setView(v)}
              >
                {t(`home.view.${v}`)}
              </button>
            );
          })}
          <Link to={`/${locale}/system`} className="btn py-1 text-sm">
            {t('home.view.system')}
          </Link>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative flex-1 sm:max-w-sm">
            <span className="sr-only">{t('home.search')}</span>
            <Icon
              name="search"
              size={16}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              className="input py-2 pl-8"
              placeholder={t('home.searchPlaceholder')}
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('home.filter.type')}>
            {(['all', ...TYPES] as const).map((ty) => (
              <button
                key={ty}
                type="button"
                className={`btn py-1 text-xs ${type === ty ? 'border-accent text-accent' : ''}`}
                aria-pressed={type === ty}
                onClick={() => setParam('type', ty === 'all' ? null : ty)}
              >
                {ty === 'all' ? t('home.filter.all') : t(`type.${ty}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={t('home.filter.level')}
            >
              {(['all', ...LEVELS] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={`btn py-1 text-xs ${level === lv ? 'border-accent text-accent' : ''}`}
                  aria-pressed={level === lv}
                  onClick={() => setParam('level', lv === 'all' ? null : String(lv))}
                >
                  {lv === 'all' ? t('home.filter.allLevels') : t(`level.${lv}`)}
                </button>
              ))}
            </div>
            {activeChapter && (
              <button
                type="button"
                className="btn border-accent py-1 text-xs text-accent"
                onClick={() => setParam('chapter', null)}
              >
                {activeChapter.number}. {tl(activeChapter.title)} ×
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {filtering && (
              <span className="text-xs text-muted">
                {t('home.showing', { n: visible.length, total: LESSONS.length })}
              </span>
            )}
            {!mapView && !filtering && emptyChapters > 0 && (
              <button
                type="button"
                className="btn py-1 text-xs text-muted"
                aria-pressed={showPlanned}
                onClick={() => setShowPlanned((v) => !v)}
              >
                {showPlanned ? t('home.hidePlanned') : t('home.showPlanned', { n: emptyChapters })}
              </button>
            )}
          </div>
        </div>
        {!mapView && visibleParts.length > 1 && (
          <nav
            aria-label={t('home.partsNav')}
            className="flex flex-wrap gap-1.5 border-t border-border/60 pt-2"
          >
            {visibleParts.map(({ part, index }) => (
              <button
                key={part.id}
                type="button"
                className="rounded-md px-2 py-0.5 text-xs text-muted transition-colors hover:bg-surface-2 hover:text-text"
                onClick={() => scrollToHeading(`part-${part.id}`)}
              >
                <span className="mr-1 font-mono">{index + 1}.</span>
                {tl(part.title)}
              </button>
            ))}
            {!filtering && (
              <span className="ml-auto flex gap-1.5">
                <button
                  type="button"
                  className="btn py-0.5 text-xs"
                  onClick={() => setOpenChapters(new Set(CHAPTERS.map((c) => c.id)))}
                >
                  {t('home.expandAll')}
                </button>
                <button
                  type="button"
                  className="btn py-0.5 text-xs"
                  onClick={() => setOpenChapters(new Set())}
                >
                  {t('home.collapseAll')}
                </button>
              </span>
            )}
          </nav>
        )}
      </div>

      {mapView && filtering && matching.length === 0 && (
        <p className="m-0 text-muted">{t('home.noResults')}</p>
      )}
      {mapView && (
        <Suspense fallback={<p className="text-muted">{t('map.loading')}</p>}>
          <CourseMapView matches={matchingIds} filtering={filtering} />
        </Suspense>
      )}

      {!mapView && filtering && visible.length === 0 && (
        <div className="flex flex-wrap items-center gap-3 text-muted">
          <p className="m-0">{t('home.noResults')}</p>
          {activeChapter && (
            <button
              type="button"
              className="btn py-1 text-xs"
              onClick={() => setParam('chapter', null)}
            >
              {t('home.filter.clearChapter')}
            </button>
          )}
        </div>
      )}

      <div className={`flex flex-col gap-10 ${mapView ? 'hidden' : ''}`}>
        {!mapView &&
          visibleParts.map(({ part, index: pi, shown }) => {
            const hideEmpty = filtering || !showPlanned;
            return (
              <section key={part.id} aria-labelledby={`part-${part.id}`}>
                <p className="label">{t('home.part', { n: pi + 1 })}</p>
                <h2
                  id={`part-${part.id}`}
                  className="mb-4 scroll-mt-20 text-2xl font-semibold tracking-tight"
                >
                  {tl(part.title)}
                </h2>
                <div className="flex flex-col gap-3">
                  {shown.map(({ c, lessons }) => {
                    if (hideEmpty && lessons.length === 0) return null;
                    // Search and filters show every match; otherwise chapters fold.
                    const open = filtering || openChapters.has(c.id);
                    const read = lessons.filter((l) => visitedSet.has(l.meta.id)).length;
                    return (
                      <div key={c.id}>
                        {lessons.length > 0 && !filtering ? (
                          <div className="mb-2 flex items-baseline gap-2">
                            <h3 className="m-0 min-w-0 flex-1 text-base font-semibold">
                              <button
                                type="button"
                                className="-mx-1 flex w-full items-baseline gap-2 rounded-md px-1 py-0.5 text-left transition-colors hover:bg-surface-2"
                                aria-expanded={open}
                                aria-controls={`chapter-${c.id}`}
                                onClick={() => toggleChapter(c.id)}
                              >
                                <Icon
                                  name="chevron"
                                  size={14}
                                  className={`shrink-0 self-center text-muted transition-transform ${open ? 'rotate-90' : ''}`}
                                />
                                <span className="font-mono text-muted">{c.number}</span>
                                {tl(c.title)}
                              </button>
                            </h3>
                            {/* Outside the heading so its accessible name stays the chapter title. */}
                            <span className="shrink-0 text-xs text-muted">
                              {read > 0
                                ? t('home.chapterRead', { v: read, n: lessons.length })
                                : t('home.lessons', { n: lessons.length })}
                            </span>
                          </div>
                        ) : (
                          <h3 className="mb-2 flex items-baseline gap-2 text-base font-semibold">
                            <span className="font-mono text-muted">{c.number}</span>
                            {tl(c.title)}
                            {lessons.length === 0 && (
                              <span className="text-xs font-normal text-muted">
                                · {t('home.comingSoon')}
                              </span>
                            )}
                          </h3>
                        )}
                        {lessons.length > 0 && !open && (
                          <p className="m-0 mb-1 truncate pl-6 text-xs text-muted">
                            {lessons
                              .slice(0, 3)
                              .map((l) => tl(l.meta.title))
                              .join(' · ')}
                            {lessons.length > 3 ? ' …' : ''}
                          </p>
                        )}
                        {lessons.length > 0 && open && (
                          <ul
                            id={`chapter-${c.id}`}
                            className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3"
                          >
                            {lessons.map((l) => (
                              <li key={l.meta.id}>
                                <LessonCard
                                  entry={l}
                                  to={lessonPath(locale, l)}
                                  visited={visitedSet.has(l.meta.id)}
                                  passed={passedSet.has(l.meta.id)}
                                />
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </div>
    </div>
  );
}

function LessonCard({
  entry,
  to,
  visited,
  passed,
}: {
  entry: LessonEntry;
  to: string;
  visited: boolean;
  passed: boolean;
}) {
  const { t, tl } = useI18n();
  return (
    <Link
      to={to}
      className="card group flex h-full flex-col gap-2 p-4 transition-colors hover:border-accent/60 hover:bg-surface-2/50"
    >
      <div className="flex items-center justify-between gap-2">
        <TypeBadge type={entry.meta.type} />
        <div className="flex items-center gap-2">
          {passed ? (
            <span
              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-ok"
              title={t('progress.completed')}
              aria-label={t('progress.completed')}
            >
              <Icon name="check" size={13} />
            </span>
          ) : visited ? (
            <span
              className="h-2 w-2 rounded-full bg-accent/60"
              title={t('progress.visited')}
              aria-label={t('progress.visited')}
            />
          ) : null}
          <LevelBadge level={entry.meta.level} />
        </div>
      </div>
      <p className="m-0 font-semibold group-hover:text-accent">
        <span className="mr-1.5 font-mono text-sm text-muted">{entry.number}</span>
        {tl(entry.meta.title)}
      </p>
      <p className="m-0 text-sm leading-6 text-muted">{tl(entry.meta.summary)}</p>
    </Link>
  );
}

/** "Pick up where you left off" for returning learners; two clear ways in for new ones. */
function ContinuePanel({
  last,
  visited,
}: {
  last: LessonEntry | undefined;
  visited: ReadonlySet<string>;
}) {
  const { t, tl, locale } = useI18n();
  const first = LESSONS[0];
  if (!last) {
    return (
      <div className="mt-5">
        <p className="label mb-2">{t('home.start.title')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {first && (
            <Link
              to={lessonPath(locale, first)}
              className="card group p-4 transition-colors hover:border-accent/60"
            >
              <p className="m-0 font-semibold group-hover:text-accent">{t('home.start.first')}</p>
              <p className="m-0 mt-1 text-sm text-muted">
                {first.number} {tl(first.meta.title)}
              </p>
            </Link>
          )}
          <Link
            to={`/${locale}/system?scenario=key-press`}
            className="card group p-4 transition-colors hover:border-accent/60"
          >
            <p className="m-0 font-semibold group-hover:text-accent">{t('home.view.system')}</p>
            <p className="m-0 mt-1 text-sm text-muted">{t('home.start.system')}</p>
          </Link>
        </div>
      </div>
    );
  }
  const from = LESSONS.indexOf(last);
  const next =
    LESSONS.slice(from + 1).find((l) => !visited.has(l.meta.id)) ??
    LESSONS.find((l) => !visited.has(l.meta.id));
  return (
    <div className="mt-5">
      <p className="label mb-2">{t('home.continue.title')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          to={lessonPath(locale, last)}
          className="card group p-4 transition-colors hover:border-accent/60"
        >
          <p className="m-0 text-xs text-muted">{t('home.continue.back')}</p>
          <p className="m-0 mt-0.5 font-semibold group-hover:text-accent">
            <span className="mr-1.5 font-mono text-sm text-muted">{last.number}</span>
            {tl(last.meta.title)}
          </p>
        </Link>
        {next && next !== last && (
          <Link
            to={lessonPath(locale, next)}
            className="card group p-4 transition-colors hover:border-accent/60"
          >
            <p className="m-0 text-xs text-muted">{t('home.continue.next')}</p>
            <p className="m-0 mt-0.5 font-semibold group-hover:text-accent">
              <span className="mr-1.5 font-mono text-sm text-muted">{next.number}</span>
              {tl(next.meta.title)}
            </p>
          </Link>
        )}
      </div>
    </div>
  );
}
