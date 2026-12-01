import { usePunctuation } from '@/i18n/I18nProvider';
import { formatElapsed, formatNs } from '@/system/format';
import type { StringKey } from '@/system/strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Logarithmic order-of-magnitude bar for the current step's latency, making the 10^6× gap
 * between cache hits and I/O visible at a glance.
 */
export function TimeScaleBar({
  stepNs,
  timeNs,
  maxNs,
  t,
}: {
  stepNs: number;
  timeNs: number;
  maxNs?: number;
  t: T;
}) {
  const { withColon } = usePunctuation();
  const maxLog = Math.max(8, Math.ceil(Math.log10(Math.max(1, maxNs ?? stepNs))));
  const pct =
    stepNs <= 0 ? 0 : Math.min(100, Math.max(2, (Math.log10(Math.max(1, stepNs)) / maxLog) * 100));
  const tone =
    stepNs >= 100_000
      ? 'bg-warn'
      : stepNs >= 1_000
        ? 'bg-accent'
        : stepNs > 0
          ? 'bg-ok'
          : 'bg-border';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-border/70 bg-surface-2/50 px-3 py-1.5 text-xs">
      <div className="flex items-center tabular-nums">
        <span className="whitespace-pre text-muted">{withColon(t('scale.step'))}</span>
        <strong className="font-mono text-text">{formatNs(stepNs)}</strong>
      </div>
      <div className="flex min-w-[11rem] flex-1 items-center gap-2">
        <div
          className="relative h-2 flex-1 overflow-hidden rounded-full bg-border/70"
          role="img"
          aria-label={t('scale.barLabel', { s: formatNs(stepNs) })}
        >
          <div
            className={`h-full rounded-full transition-all ${tone}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="hidden text-[11px] text-muted sm:inline">
          {t('scale.legend', { max: formatNs(10 ** maxLog) })}
        </span>
      </div>
      <span className="text-muted tabular-nums">
        {withColon(t('scale.total'))}
        <strong className="font-mono text-text">{formatElapsed(timeNs)}</strong>
      </span>
    </div>
  );
}
