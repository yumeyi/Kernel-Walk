import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { buildLearningPath } from '@/lessons/learningPath';
import { CHAPTERS } from '@/lessons/parts';
import { LESSONS, lessonById, lessonPath } from '@/lessons/registry';
import { LevelBadge, TypeBadge } from './Badges';
import { usePageMeta } from './usePageMeta';
import { loadProgress } from './progress';

export function LearningPathPage() {
  const { t, tl, locale, withColon, joinList } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTarget = searchParams.get('target') ?? '';
  const target = lessonById(rawTarget)?.meta.id ?? '';
  const progress = useMemo(loadProgress, []);
  const visited = useMemo(() => new Set(progress.visited), [progress]);
  const passed = useMemo(() => new Set(progress.quizPassed), [progress]);

  usePageMeta(`${t('path.title')} · ${t('app.title')}`, t('path.intro'));

  const path = useMemo(() => buildLearningPath(LESSONS, target || undefined), [target]);
  const numberOf = (id: string) => lessonById(id)?.number ?? '';

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t('path.title')}</h1>
      <p className="mt-2 text-muted">{t('path.intro')}</p>
      <label className="mt-4 block text-sm">
        <span className="text-muted">{t('path.target')}</span>
        <select
          className="input mt-1 w-full"
          value={target}
          onChange={(e) =>
            setSearchParams(e.target.value ? { target: e.target.value } : {}, { replace: true })
          }
        >
          <option value="">{t('path.all')}</option>
          {CHAPTERS.map((c) => {
            const items = LESSONS.filter((l) => l.chapter.id === c.id);
            if (items.length === 0) return null;
            return (
              <optgroup key={c.id} label={`${c.number}. ${tl(c.title)}`}>
                {items.map((l) => (
                  <option key={l.meta.id} value={l.meta.id}>
                    {l.number} {tl(l.meta.title)}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </label>
      <p className="mt-3 text-sm text-muted" aria-live="polite">
        {t('path.count', { n: path.length })}
      </p>
      <ol className="mt-4 space-y-2">
        {path.map((s, i) => (
          <li
            key={s.lesson.meta.id}
            className="rounded-lg border border-border bg-surface p-3"
            style={{ marginLeft: `${Math.min(s.depth, 6) * 0.5}rem` }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted">{i + 1}.</span>
              <Link
                className="font-medium text-accent underline-offset-2 hover:underline"
                to={lessonPath(locale, s.lesson)}
              >
                {s.lesson.number} {tl(s.lesson.meta.title)}
              </Link>
              <TypeBadge type={s.lesson.meta.type} />
              <LevelBadge level={s.lesson.meta.level} />
              {passed.has(s.lesson.meta.id) ? (
                <span className="text-xs text-ok">{t('progress.completed')}</span>
              ) : (
                visited.has(s.lesson.meta.id) && (
                  <span className="text-xs text-accent">{t('progress.visited')}</span>
                )
              )}
            </div>
            {s.prerequisites.length > 0 && (
              <p className="mt-1 text-xs text-muted">
                {withColon(t('lesson.prerequisites'))}
                {joinList(s.prerequisites.map(numberOf))}
              </p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
