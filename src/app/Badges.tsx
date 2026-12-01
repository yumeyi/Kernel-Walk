import { useI18n } from '@/i18n/I18nProvider';
import type { LessonLevel, LessonType } from '@/lessons/types';

const TYPE_STYLE: Record<LessonType, string> = {
  sim: 'border-accent/40 text-accent',
  step: 'border-ok/40 text-ok',
  explorer: 'border-[rgb(var(--badge-explorer))]/50 text-[rgb(var(--badge-explorer))]',
  calc: 'border-warn/50 text-warn',
};

export function TypeBadge({ type }: { type: LessonType }) {
  const { t } = useI18n();
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${TYPE_STYLE[type]}`}>
      {t(`type.${type}`)}
    </span>
  );
}

export function LevelBadge({ level }: { level: LessonLevel }) {
  const { t } = useI18n();
  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] text-muted"
      title={t(`level.${level}`)}
    >
      <span aria-hidden="true" className="tracking-tighter">
        {'●'.repeat(level)}
        <span className="opacity-30">{'●'.repeat(3 - level)}</span>
      </span>
      {t(`level.${level}`)}
    </span>
  );
}
