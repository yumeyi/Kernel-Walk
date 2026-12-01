import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { lessonById, lessonPath } from '@/lessons/registry';

/**
 * Cross-lesson link for MDX prose. Resolves locale and chapter path automatically from `id`.
 * If the target lesson is planned but not yet built, degrades cleanly to styled text instead of a 404.
 */
export function LessonLink({ id, children }: { id: string; children?: ReactNode }) {
  const { locale, t, tl } = useI18n();
  const entry = lessonById(id);
  if (entry) {
    return (
      <Link to={lessonPath(locale, entry)}>
        {children ?? `${entry.number} ${tl(entry.meta.title)}`}
      </Link>
    );
  }
  return (
    <span className="text-muted" title={t('home.comingSoon')}>
      {children ?? id}
    </span>
  );
}
