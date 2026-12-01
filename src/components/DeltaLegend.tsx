import { useI18n } from '@/i18n/I18nProvider';

/** One-line key explaining the outline, shown under a stage that uses `delta` (see `delta.ts`). */
export function DeltaLegend() {
  const { t } = useI18n();
  return (
    <p className="m-0 flex items-center gap-2 text-xs text-muted">
      <span className="delta-swatch inline-block h-3 w-4" aria-hidden="true" />
      {t('delta.legend')}
    </p>
  );
}
