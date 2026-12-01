import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type LazyExoticComponent,
} from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import type { Locale } from '@/i18n/locales';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Icon } from '@/components/Icon';
import { isTypingTarget } from '@/components/usePlayer';
import { mdxComponents } from '@/components/mdxComponents';
import { ConventionsContext } from '@/components/conventionsContext';
import { TryItJumpContext } from '@/components/tryItContext';
import { Quiz } from '@/components/Quiz';
import { CHAPTERS } from '@/lessons/parts';
import { findLesson, LESSONS, lessonById, lessonPath, type LessonEntry } from '@/lessons/registry';
import type { QuizQuestion, QuizTryIt } from '@/lessons/types';
import { LevelBadge, TypeBadge } from './Badges';
import { LayerMap } from './LayerMap';
import { NotFound } from './NotFound';
import { usePageMeta } from './usePageMeta';
import { loadProgress, markLessonVisited, markQuizPassed } from './progress';
import { ScenarioLinks } from './system/ScenarioLinks';

// Lazy components must be created once per lesson, not on every render.
const lessonCache = new Map<string, LazyExoticComponent<ComponentType>>();
const contentCache = new Map<string, LazyExoticComponent<ComponentType<{ components?: object }>>>();

// Chapters that have lessons, for the table-of-contents drawer (static data).
const BUILT_CHAPTERS = CHAPTERS.map((c) => ({
  chapter: c,
  lessons: LESSONS.filter((l) => l.chapter.id === c.id),
})).filter((g) => g.lessons.length > 0);

function lazyLesson(e: LessonEntry) {
  let c = lessonCache.get(e.meta.id);
  if (!c) lessonCache.set(e.meta.id, (c = lazy(e.loadLesson)));
  return c;
}

function lazyConventions(e: LessonEntry, locale: Locale) {
  const load = e.loadConventions;
  if (!load) return null;
  const key = `${e.meta.id}:${locale}:conventions`;
  let c = contentCache.get(key);
  if (!c) contentCache.set(key, (c = lazy(() => load(locale))));
  return c;
}

function lazyContent(e: LessonEntry, locale: Locale) {
  const key = `${e.meta.id}:${locale}`;
  let c = contentCache.get(key);
  if (!c) contentCache.set(key, (c = lazy(() => e.loadContent(locale))));
  return c;
}

export function LessonPage() {
  const { chapterId, lessonId } = useParams();
  const entry = findLesson(chapterId, lessonId);
  if (!entry) return <NotFound lesson />;
  // Keyed so all lesson state resets when navigating between lessons.
  return <LessonView key={entry.meta.id} entry={entry} />;
}

function LessonView({ entry }: { entry: LessonEntry }) {
  const { t, tl, locale } = useI18n();
  const { meta, chapter } = entry;
  // Bumped after dropping a failed lazy chunk so this view re-renders with a fresh one.
  const [, setRetries] = useState(0);
  const Interactive = lazyLesson(entry);
  const Content = lazyContent(entry, locale);
  const Conventions = lazyConventions(entry, locale);
  const retryLesson = () => {
    lessonCache.delete(entry.meta.id);
    setRetries((n) => n + 1);
  };
  const retryContent = () => {
    contentCache.delete(`${entry.meta.id}:${locale}`);
    setRetries((n) => n + 1);
  };
  const retryConventions = () => {
    contentCache.delete(`${entry.meta.id}:${locale}:conventions`);
    setRetries((n) => n + 1);
  };
  const [quiz, setQuiz] = useState<QuizQuestion[]>([]);
  // "Open in the simulator" from a quiz question: put its data in the URL and remount the
  // simulator so it reads the new parameters, then bring it into view.
  const [, setSearchParams] = useSearchParams();
  const [simEpoch, setSimEpoch] = useState(0);
  // The router commits navigations inside a transition, so remounting in the same event would
  // let the simulator read the *old* URL. Remount only once the new location has committed.
  const location = useLocation();
  const remountPending = useRef(false);
  // Most lessons read their URL parameters when they mount, so a URL that changes under an open
  // lesson (back/forward, or an edited address: a POP navigation) also needs a remount. The
  // lessons' own parameter updates replace the entry and are not POPs. An edited address keeps
  // `location.key` at "default" (the entry has no history state), so compare the URL as well.
  const navigationType = useNavigationType();
  const lastLocation = useRef({
    key: location.key,
    pathname: location.pathname,
    search: location.search,
  });
  useLayoutEffect(() => {
    const prev = lastLocation.current;
    const pop =
      navigationType === 'POP' &&
      (location.key !== prev.key ||
        location.pathname !== prev.pathname ||
        location.search !== prev.search);
    lastLocation.current = {
      key: location.key,
      pathname: location.pathname,
      search: location.search,
    };
    if (!remountPending.current && !pop) return;
    remountPending.current = false;
    setSimEpoch((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, location.pathname, location.search]);
  const showSimulator = useCallback(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const sim = document.getElementById('lesson-sim');
    sim?.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Move focus too, so keyboard and screen-reader users continue in the simulator.
    sim?.focus({ preventScroll: true });
  }, []);
  const tryInSimulator = (params: QuizTryIt) => {
    remountPending.current = true;
    setSearchParams(new URLSearchParams(params));
    showSimulator();
  };
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [tocQuery, setTocQuery] = useState('');
  const drawerRef = useRef<HTMLElement>(null);
  const drawerToggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!drawerOpen) {
      setTocQuery('');
      return;
    }
    const id = window.setTimeout(() => {
      drawerRef.current?.querySelector<HTMLElement>('[aria-current="page"]')?.scrollIntoView?.({
        block: 'nearest',
      });
    }, 0);
    return () => window.clearTimeout(id);
  }, [drawerOpen]);

  const [progress, setProgress] = useState(loadProgress);
  const visitedSet = useMemo(() => new Set(progress.visited), [progress.visited]);
  const passedSet = useMemo(() => new Set(progress.quizPassed), [progress.quizPassed]);
  const filteredChapters = useMemo(() => {
    const q = tocQuery.trim().toLowerCase();
    if (!q) return BUILT_CHAPTERS;
    return BUILT_CHAPTERS.map(({ chapter: c, lessons }) => ({
      chapter: c,
      lessons: lessons.filter((l) =>
        `${l.number} ${l.meta.id} ${l.meta.title.en} ${l.meta.title['zh-TW']} ${c.number} ${c.title.en} ${c.title['zh-TW']}`
          .toLowerCase()
          .includes(q),
      ),
    })).filter((g) => g.lessons.length > 0);
  }, [tocQuery]);

  useEffect(() => {
    window.scrollTo(0, 0);
    markLessonVisited(entry.meta.id);
    let live = true;
    entry
      .loadQuiz()
      .then((m) => live && setQuiz(m.default))
      .catch((e: unknown) => console.error('Quiz failed to load:', e)); // the lesson stays usable without it
    return () => {
      live = false;
    };
  }, [entry]);

  useEffect(() => {
    setProgress(loadProgress());
  }, [drawerOpen, entry.meta.id]);

  usePageMeta(`${entry.number} ${tl(meta.title)} · ${t('app.title')}`, tl(meta.summary));

  const idx = LESSONS.indexOf(entry);
  const prev = LESSONS[idx - 1];
  const next = LESSONS[idx + 1];
  const navigate = useNavigate();
  const prevPath = prev ? lessonPath(locale, prev) : null;
  const nextPath = next ? lessonPath(locale, next) : null;

  // P / N: previous / next lesson. Letters, not arrows: the arrows step the simulation.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (isTypingTarget(e.target) || e.defaultPrevented) return;
      const to =
        e.key === 'n' || e.key === 'N'
          ? nextPath
          : e.key === 'p' || e.key === 'P'
            ? prevPath
            : null;
      if (!to) return;
      e.preventDefault();
      navigate(to);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, prevPath, nextPath]);
  const prereqs = meta.prerequisites
    .map(lessonById)
    .filter((x): x is LessonEntry => x !== undefined);
  const loading = <p className="py-10 text-center text-muted">{t('lesson.loading')}</p>;
  const failed = (reset: () => void) => (
    <div role="alert" className="card my-4 p-4">
      <p className="m-0 font-medium">{t('error.title')}</p>
      <p className="m-0 mt-1 text-sm text-muted">{t('error.body')}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn btn-primary" onClick={reset}>
          {t('quiz.tryAgain')}
        </button>
        <button type="button" className="btn" onClick={() => window.location.reload()}>
          {t('error.reload')}
        </button>
      </div>
    </div>
  );
  // Shown by the lesson's Workbench as a side tab next to the simulator.
  const conventions = Conventions && (
    <ErrorBoundary key={`${entry.meta.id}:${locale}`} fallback={failed} onReset={retryConventions}>
      <Suspense fallback={loading}>
        <Conventions components={mdxComponents} />
      </Suspense>
    </ErrorBoundary>
  );

  return (
    <article>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label={t('nav.breadcrumb')} className="text-sm text-muted">
          <Link to={`/${locale}`} className="hover:text-text">
            {t('nav.overview')}
          </Link>
          <span className="mx-1.5">/</span>
          <span>{tl(chapter.part.title)}</span>
          <span className="mx-1.5">/</span>
          <Link to={`/${locale}?chapter=${chapter.id}`} className="hover:text-text">
            {chapter.number}. {tl(chapter.title)}
          </Link>
        </nav>
        <button
          type="button"
          className="btn py-1 text-xs"
          ref={drawerToggleRef}
          aria-expanded={drawerOpen}
          aria-controls="lesson-toc-drawer"
          onClick={() => setDrawerOpen((o) => !o)}
        >
          <Icon name={drawerOpen ? 'x' : 'menu'} size={14} />
          {drawerOpen ? t('nav.chaptersClose') : t('nav.chapters')}
        </button>
      </div>

      {drawerOpen && (
        <nav
          ref={drawerRef}
          id="lesson-toc-drawer"
          aria-label={t('nav.chapters')}
          // Esc closes the drawer (it does not navigate) and returns focus to its toggle
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || e.nativeEvent.isComposing) return;
            setDrawerOpen(false);
            drawerToggleRef.current?.focus();
          }}
          className="card mb-5 max-h-80 overflow-y-auto p-3"
        >
          <div className="mb-3 flex items-center gap-2">
            <label className="relative flex-1 sm:max-w-xs">
              <span className="sr-only">{t('lesson.tocSearch')}</span>
              <Icon
                name="search"
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                className="input py-1 pl-7 text-xs"
                placeholder={t('lesson.tocSearch')}
                value={tocQuery}
                onChange={(e) => setTocQuery(e.target.value)}
              />
            </label>
          </div>
          {filteredChapters.length === 0 ? (
            <p className="m-0 py-2 text-xs text-muted">{t('home.noResults')}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredChapters.map(({ chapter: c, lessons }) => (
                <div key={c.id}>
                  <p className="label mb-1">
                    {c.number}. {tl(c.title)}
                  </p>
                  <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-sm">
                    {lessons.map((l) => {
                      const current = l.meta.id === entry.meta.id;
                      const passed = passedSet.has(l.meta.id);
                      const visited = visitedSet.has(l.meta.id);
                      return (
                        <li key={l.meta.id}>
                          <Link
                            to={lessonPath(locale, l)}
                            aria-current={current ? 'page' : undefined}
                            onClick={() => setDrawerOpen(false)}
                            className={`flex items-baseline gap-1.5 rounded px-2 py-1 transition-colors ${
                              current
                                ? 'bg-accent/15 font-semibold text-accent'
                                : 'text-muted hover:bg-surface-2 hover:text-text'
                            }`}
                          >
                            <span className="shrink-0 font-mono text-xs">{l.number}</span>
                            <span className="min-w-0 flex-1">{tl(l.meta.title)}</span>
                            {passed ? (
                              <Icon
                                name="check"
                                size={12}
                                className="shrink-0 self-center text-ok"
                              />
                            ) : visited ? (
                              <span
                                className="h-1.5 w-1.5 shrink-0 self-center rounded-full bg-accent/70"
                                aria-hidden="true"
                              />
                            ) : null}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </nav>
      )}

      <header className="mb-5">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          <span className="mr-2 font-mono text-muted">{entry.number}</span>
          {tl(meta.title)}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <TypeBadge type={meta.type} />
          <LevelBadge level={meta.level} />
          <LayerMap chapterId={chapter.id} />
        </div>
        <p className="mt-3 max-w-3xl text-muted">{tl(meta.summary)}</p>
        {prereqs.length > 0 && (
          <p className="mt-2 text-sm">
            <span className="text-muted">
              {t('lesson.prerequisites')}
              {t('punct.colon')}
            </span>
            {prereqs.map((p, i) => (
              <span key={p.meta.id}>
                {i > 0 && ' · '}
                <Link
                  className="text-accent underline-offset-2 hover:underline"
                  to={lessonPath(locale, p)}
                >
                  {p.number} {tl(p.meta.title)}
                </Link>
              </span>
            ))}
          </p>
        )}
        <ScenarioLinks lessonIds={[meta.id]} layout="inline" />
      </header>

      <div id="lesson-sim" tabIndex={-1} className="scroll-mt-20 outline-none">
        <ErrorBoundary fallback={failed} onReset={retryLesson}>
          <Suspense fallback={loading}>
            <ConventionsContext.Provider value={conventions}>
              <Interactive key={simEpoch} />
            </ConventionsContext.Provider>
          </Suspense>
        </ErrorBoundary>
      </div>

      <div className="prose mt-10">
        <ErrorBoundary key={`${entry.meta.id}:${locale}`} fallback={failed} onReset={retryContent}>
          <Suspense fallback={loading}>
            <TryItJumpContext.Provider value={showSimulator}>
              <Content components={mdxComponents} />
            </TryItJumpContext.Provider>
          </Suspense>
        </ErrorBoundary>
      </div>

      {quiz.length > 0 && (
        <section className="mt-12 max-w-3xl" aria-labelledby="quiz-title">
          <h2 id="quiz-title" className="mb-4 text-xl font-semibold">
            {t('lesson.quiz')}
          </h2>
          <Quiz
            questions={quiz}
            onAllCorrect={() => markQuizPassed(entry.meta.id)}
            onTry={tryInSimulator}
          />
        </section>
      )}

      {meta.references.length > 0 && (
        <section className="mt-10 max-w-3xl text-sm text-muted">
          <h2 className="mb-2 text-base font-semibold text-text">{t('lesson.references')}</h2>
          <ul className="list-disc pl-5">
            {meta.references.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
      )}

      <nav
        aria-label={t('nav.lessonPagination')}
        className="mt-12 flex justify-between gap-3 border-t border-border pt-6"
      >
        {prev ? (
          <Link
            className="btn max-w-[48%] justify-start text-left"
            to={lessonPath(locale, prev)}
            aria-keyshortcuts="P"
          >
            <span>
              <span className="block text-xs text-muted">
                ← {t('lesson.prev')}{' '}
                <kbd
                  aria-hidden="true"
                  className="rounded border border-border px-1 font-mono text-[10px]"
                >
                  P
                </kbd>
              </span>
              {prev.number} {tl(prev.meta.title)}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            className="btn max-w-[48%] justify-end text-right"
            to={lessonPath(locale, next)}
            aria-keyshortcuts="N"
          >
            <span>
              <span className="block text-xs text-muted">
                <kbd
                  aria-hidden="true"
                  className="rounded border border-border px-1 font-mono text-[10px]"
                >
                  N
                </kbd>{' '}
                {t('lesson.next')} →
              </span>
              {next.number} {tl(next.meta.title)}
            </span>
          </Link>
        )}
      </nav>
    </article>
  );
}
