import { usePunctuation } from '@/i18n/I18nProvider';
import { Metric, MetricGrid } from '@/components/Metric';
import { shownSeconds, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const fmt = (v: number, digits = 1) => (Math.round(v * 10 ** digits) / 10 ** digits).toString();

/** The rounds as bars plus the running tally. Renders `state` only. */
export function Stage({
  state,
  t,
  memoryMB,
  stopcopySeconds,
}: {
  state: State;
  t: T;
  memoryMB: number;
  stopcopySeconds: number;
}) {
  const { withColon } = usePunctuation();
  const pct = (mb: number) => `${Math.max(0.5, Math.min(100, (mb / memoryMB) * 100))}%`;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="m-0">
        <span className="text-xs text-muted">{withColon(t('vm.where'))}</span>
        <span className={`font-semibold ${state.runsOn === 'nowhere' ? 'text-err' : ''}`}>
          {t(`vm.${state.runsOn}` as StringKey)}
        </span>
      </p>
      <section aria-label={t('col.rounds')} className="flex flex-col gap-1.5">
        <h3 className="label m-0">{t('col.rounds')}</h3>
        {state.rounds.map((r, i) => (
          <div key={i}>
            <div
              className="h-4 rounded bg-accent"
              style={{ width: pct(r.sent) }}
              aria-hidden="true"
            />
            <p className="m-0 text-[11px] text-muted">
              {withColon(t('round.label', { n: i + 1 }))}
              {t('round.detail', {
                sent: fmt(r.sent),
                secs: shownSeconds(r.seconds),
                dirty: fmt(r.dirtied),
              })}
            </p>
          </div>
        ))}
        {state.phase !== 'precopy' && (
          <div>
            <div
              className="h-4 rounded bg-err"
              style={{ width: pct(state.rounds.at(-1)?.dirtied ?? 0) }}
              aria-hidden="true"
            />
            <p className="m-0 text-[11px] text-err">{t('stop.label')}</p>
          </div>
        )}
      </section>
      <MetricGrid>
        <Metric
          label={t('metric.total')}
          value={`${fmt(state.elapsedSeconds, 2)} ${t('unit.s')}`}
        />
        <Metric
          label={t('metric.down')}
          value={state.downtimeMs === null ? '…' : `${fmt(state.downtimeMs)} ${t('unit.ms')}`}
        />
        <Metric label={t('metric.sent')} value={`${fmt(state.sentMB, 0)} MB`} />
        <Metric label={t('metric.rounds')} value={String(state.rounds.length)} />
      </MetricGrid>
      <p className="m-0 text-xs text-muted">
        {t('metric.stopcopy')} {fmt(stopcopySeconds, 2)} {t('unit.s')}
      </p>
    </div>
  );
}
