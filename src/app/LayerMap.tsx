import { Link } from 'react-router-dom';
import { useI18n } from '@/i18n/I18nProvider';
import { CHAPTER_LAYERS, CHAPTER_SCENARIO, LAYERS } from '@/lessons/layers';

/**
 * Tiny three-layer stack (user space / kernel / hardware) with this chapter's layers filled, so
 * every lesson is placed in one mental model. Links directly to the matching System in Motion
 * scenario, which uses the same layers.
 */
export function LayerMap({ chapterId }: { chapterId: string }) {
  const { t, locale } = useI18n();
  const on = CHAPTER_LAYERS[chapterId];
  if (!on) return null;
  const scenario = CHAPTER_SCENARIO[chapterId];
  const names = LAYERS.filter((l) => on.includes(l)).map((l) => t(`layer.${l}`));
  const label = t('layer.label', { layers: names.join(t('layer.sep')) });
  const to = scenario ? `/${locale}/system?scenario=${scenario}` : `/${locale}/system`;
  return (
    <Link
      to={to}
      className="group inline-flex items-center gap-2 rounded-md border border-border/70 bg-surface-2/60 px-2 py-0.5 text-xs text-muted transition-colors hover:border-accent hover:text-text"
      aria-label={label}
      title={label}
    >
      <span className="flex w-14 flex-col gap-px" aria-hidden="true">
        {LAYERS.map((l) => (
          <span
            key={l}
            className={`h-1.5 rounded-sm ${on.includes(l) ? 'bg-accent' : 'bg-border'}`}
          />
        ))}
      </span>
      <span aria-hidden="true">
        {t('layer.prefix')}
        {names.join(t('layer.sep'))}
      </span>
      <span aria-hidden="true" className="text-muted group-hover:text-accent">
        →
      </span>
    </Link>
  );
}
