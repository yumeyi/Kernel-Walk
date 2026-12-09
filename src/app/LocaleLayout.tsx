import { lazy, Suspense, useEffect, useState, type MouseEvent } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { I18nProvider, useI18n } from '@/i18n/I18nProvider';
import { detectLocale, isLocale, LOCALE_LABEL, saveLocale, type Locale } from '@/i18n/locales';
import { Icon } from '@/components/Icon';
import { isTypingTarget } from '@/components/usePlayer';
import { chapterById } from '@/lessons/parts';
import { LayoutWidthContext } from './layoutWidth';
import { useTheme } from './theme';

const CommandPalette = lazy(() => import('./CommandPalette'));

export const REPO_URL = 'https://github.com/yumeyi/Kernel-Walk';

/** Non-chapter pages under `/:lang` (see router.tsx), kept whole when the locale prefix is missing. */
const TOP_LEVEL_PAGES = new Set(['path', 'glossary', 'system']);

export function LocaleLayout() {
  const { lang } = useParams();
  const location = useLocation();
  if (!isLocale(lang)) {
    const targetLocale = detectLocale();
    // If someone omitted the locale prefix (e.g. #/cpu-scheduling/cpu-scheduler or #/system),
    // keep the whole path.
    // Otherwise replace the mistyped locale prefix (e.g. #/zh/... → #/zh-TW/...) while preserving search.
    const rest =
      lang && (chapterById(lang) || TOP_LEVEL_PAGES.has(lang))
        ? location.pathname
        : lang
          ? location.pathname.slice(lang.length + 1)
          : '';
    return <Navigate to={`/${targetLocale}${rest}${location.search}`} replace />;
  }
  return (
    <I18nProvider locale={lang}>
      <Shell locale={lang} />
    </I18nProvider>
  );
}

function Shell({ locale }: { locale: Locale }) {
  const { t, withColon } = useI18n();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [cmdOpen, setCmdOpen] = useState(false);
  const [wide, setWide] = useState(false);
  const widthCls = wide ? 'max-w-[2400px] min-[1800px]:px-6' : 'max-w-7xl';
  const other: Locale = locale === 'en' ? 'zh-TW' : 'en';
  const switchPath = `${location.pathname.replace(/^\/[^/]+/, `/${other}`)}${location.search}`;

  useEffect(() => {
    document.documentElement.lang = locale;
    saveLocale(locale);
  }, [locale]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      if (e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
      if (e.key === 'l' || e.key === 'L') navigate(switchPath);
      else if (e.key === 't' || e.key === 'T') toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate, switchPath, toggle]);

  const skipToMain = (e: MouseEvent<HTMLAnchorElement>) => {
    // Prevent changing location.hash (which HashRouter would treat as navigating to /main).
    e.preventDefault();
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView?.();
  };

  return (
    <LayoutWidthContext.Provider value={setWide}>
      <div className="flex min-h-screen flex-col">
        <a
          href="#main"
          onClick={skipToMain}
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-1"
        >
          {t('app.skip')}
        </a>
        <header className="sticky top-0 z-30 border-b border-border bg-bg/85 backdrop-blur">
          <div className={`mx-auto flex h-14 ${widthCls} items-center gap-3 px-4`}>
            <Link
              to={`/${locale}`}
              className="flex items-center gap-2 font-semibold tracking-tight"
            >
              <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={24} height={24} />
              <span className="sr-only sm:not-sr-only">{t('app.title')}</span>
            </Link>
            <nav aria-label={t('nav.primary')} className="ml-auto flex items-center gap-1.5">
              {/* Phones show icons only; the labels would otherwise break mid-word ("學習路／徑"). */}
              <Link
                to={`/${locale}/path`}
                className="btn whitespace-nowrap px-2.5"
                title={t('nav.path')}
              >
                <Icon name="path" size={16} className="sm:hidden" />
                <span className="sr-only sm:not-sr-only">{t('nav.path')}</span>
              </Link>
              <Link
                to={`/${locale}/glossary`}
                className="btn whitespace-nowrap px-2.5"
                title={t('nav.glossary')}
              >
                <Icon name="book" size={16} className="sm:hidden" />
                <span className="sr-only sm:not-sr-only">{t('nav.glossary')}</span>
              </Link>
              <Link
                to={`/${locale}/system`}
                className="btn whitespace-nowrap px-2.5"
                title={t('nav.system')}
              >
                <Icon name="layers" size={16} className="md:hidden" />
                <span className="sr-only md:not-sr-only">{t('nav.system')}</span>
              </Link>
              <button
                type="button"
                className="btn px-2"
                onClick={() => setCmdOpen(true)}
                title={`${t('nav.quickJump')} (Ctrl/⌘+K)`}
                aria-label={t('nav.quickJump')}
              >
                <Icon name="search" size={16} />
              </button>
              <Link
                to={switchPath}
                className="btn whitespace-nowrap px-2.5"
                title={`${t('nav.language')} (L)`}
                lang={other}
                hrefLang={other}
              >
                <Icon name="globe" size={16} />
                <span>{LOCALE_LABEL[other]}</span>
              </Link>
              <button
                className="btn px-2"
                onClick={toggle}
                title={`${theme === 'dark' ? t('nav.theme.toLight') : t('nav.theme.toDark')} (T)`}
                aria-label={theme === 'dark' ? t('nav.theme.toLight') : t('nav.theme.toDark')}
              >
                <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
              </button>
              <a
                className="btn px-2"
                href={REPO_URL}
                target="_blank"
                rel="noreferrer"
                title={t('nav.github')}
                aria-label={t('nav.github')}
              >
                <Icon name="github" />
              </a>
            </nav>
          </div>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className={`mx-auto w-full ${widthCls} flex-1 px-4 py-6 outline-none sm:py-8`}
        >
          <Outlet />
        </main>
        {cmdOpen && (
          <Suspense fallback={null}>
            <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />
          </Suspense>
        )}
        <footer className="border-t border-border">
          <div
            className={`mx-auto flex ${widthCls} flex-col gap-1 px-4 py-5 text-xs text-muted sm:flex-row sm:justify-between`}
          >
            <span>
              {t('footer.note')}{' '}
              <a
                className="underline underline-offset-2 hover:text-text"
                href={`${REPO_URL}#license`}
                target="_blank"
                rel="noreferrer"
              >
                {t('footer.license')}
              </a>
              {' · '}
              <a
                className="underline underline-offset-2 hover:text-text"
                href={`${import.meta.env.BASE_URL}THIRD_PARTY_LICENSES.txt`}
                target="_blank"
                rel="noreferrer"
              >
                {t('footer.thirdParty')}
              </a>
            </span>
            <span>
              {withColon(t('shortcuts.title'))}
              {t('shortcuts.body')}
            </span>
          </div>
        </footer>
      </div>
    </LayoutWidthContext.Provider>
  );
}
