import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { usePageMeta } from './usePageMeta';

/** `lesson`: a lesson URL whose id does not exist; otherwise any unknown page. */
export function NotFound({ lesson = false }: { lesson?: boolean }) {
  const { t, locale } = useI18n();
  const message = t(lesson ? 'lesson.notFound' : 'page.notFound');
  usePageMeta(`${message} · ${t('app.title')}`, message);
  return (
    <div className="py-16 text-center">
      <h1 className="text-lg font-normal">{message}</h1>
      <Link className="btn mt-4" to={`/${locale}`}>
        {t('lesson.backHome')}
      </Link>
    </div>
  );
}
