import { useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';

interface ProgressSummaryProps {
  visited: number;
  passed: number;
  total: number;
  onReset: () => void;
}

/** One-line learning progress with a two-step reset (no modal dialog to trap focus). */
export function ProgressSummary({ visited, passed, total, onReset }: ProgressSummaryProps) {
  const { t } = useI18n();
  const [confirming, setConfirming] = useState(false);
  if (visited === 0 && passed === 0) return null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <p className="m-0 text-muted">{t('progress.summary', { v: visited, total, q: passed })}</p>
      {confirming ? (
        <span className="flex items-center gap-1.5" role="group" aria-label={t('progress.reset')}>
          <span className="text-muted">{t('progress.resetConfirm')}</span>
          <button
            type="button"
            className="btn py-0.5 text-xs text-err"
            onClick={() => {
              setConfirming(false);
              onReset();
            }}
          >
            {t('progress.resetYes')}
          </button>
          <button
            type="button"
            className="btn py-0.5 text-xs"
            autoFocus
            onClick={() => setConfirming(false)}
          >
            {t('progress.resetNo')}
          </button>
        </span>
      ) : (
        <button type="button" className="btn py-0.5 text-xs" onClick={() => setConfirming(true)}>
          {t('progress.reset')}
        </button>
      )}
    </div>
  );
}
