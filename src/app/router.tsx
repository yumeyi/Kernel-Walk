import { lazy, Suspense, type ReactNode } from 'react';
import { createHashRouter, Navigate, useLocation } from 'react-router-dom';
import { detectLocale } from '@/i18n/locales';
import { LocaleLayout } from './LocaleLayout';
import { HomePage } from './HomePage';
import { LessonPage } from './LessonPage';
import { NotFound } from './NotFound';

// Pages most visitors never open stay out of the first download.
const SystemPage = lazy(() => import('./SystemPage'));
const GlossaryPage = lazy(() =>
  import('./GlossaryPage').then((m) => ({ default: m.GlossaryPage })),
);
const LearningPathPage = lazy(() =>
  import('./LearningPathPage').then((m) => ({ default: m.LearningPathPage })),
);

const page = (el: ReactNode) => <Suspense fallback={null}>{el}</Suspense>;

export const routes = [
  { path: '/', element: <RootRedirect /> },
  {
    path: '/:lang',
    element: <LocaleLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'path', element: page(<LearningPathPage />) },
      { path: 'glossary', element: page(<GlossaryPage />) },
      { path: 'system', element: page(<SystemPage />) },
      { path: ':chapterId/:lessonId', element: <LessonPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  // Paths such as //glossary or //zh-TW/glossary match nothing above.
  { path: '*', element: <CleanPath /> },
];

// Hash routing: GitHub Pages has no SPA fallback, and it keeps the build path-independent.
export const router = createHashRouter(routes);

function RootRedirect() {
  // Keep the query so links like #/?view=map survive the locale redirect.
  const { search } = useLocation();
  return <Navigate to={`/${detectLocale()}${search}`} replace />;
}

function CleanPath() {
  // Collapse repeated slashes (a typo in a hand-edited link); anything else goes to the home page.
  const { pathname, search } = useLocation();
  const clean = pathname.replace(/\/{2,}/g, '/');
  const to = clean !== pathname && clean !== '/' ? clean : `/${detectLocale()}`;
  return <Navigate to={`${to}${search}`} replace />;
}
