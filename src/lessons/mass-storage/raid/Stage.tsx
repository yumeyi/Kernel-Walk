import { Metric, MetricGrid } from '@/components/Metric';
import { capacity, faultTolerance, smallWriteIos, STRIPES, type RaidState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const has = (list: [number, number][], d: number, s: number) =>
  list.some(([a, b]) => a === d && b === s);

export function Stage({ state, t }: { state: RaidState; t: T }) {
  const status = state.lost
    ? 'lost'
    : state.rebuilding !== null
      ? 'rebuilding'
      : state.failed.some(Boolean)
        ? 'degraded'
        : 'ok';
  const small = smallWriteIos(state.level);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <p
        className={`m-0 text-sm font-semibold ${
          status === 'lost' ? 'text-err' : status === 'ok' ? 'text-ok' : 'text-warn'
        }`}
      >
        {t(`array.status.${status}` as StringKey, { d: state.rebuilding ?? 0 })}
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[20rem] border-separate border-spacing-1 text-center text-xs">
          <thead>
            <tr>
              <th />
              {Array.from({ length: state.disks }, (_, d) => (
                <th
                  key={d}
                  className={`rounded px-1 py-1 font-semibold ${state.failed[d] ? 'bg-err/20 text-err' : 'bg-surface-2'}`}
                >
                  {t('disk.label', { d })}
                  {state.failed[d] && (
                    <span className="block text-[0.65rem]">{t('disk.failed')}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: STRIPES }, (_, s) => (
              <tr key={s}>
                <th scope="row" className="pr-1 text-left font-medium text-muted">
                  {t('stripe.label', { s })}
                </th>
                {Array.from({ length: state.disks }, (_, d) => {
                  const c = state.cells[d]![s]!;
                  const reading = has(state.reading, d, s);
                  const writing = has(state.writing, d, s);
                  const label = t('cell.label', {
                    d,
                    s,
                    kind: t(`cell.${c.kind}` as StringKey),
                    lbn: c.lbn === null ? '' : ` ${c.lbn}`,
                    v: c.value === null ? t('disk.blank') : c.value,
                  });
                  return (
                    <td
                      key={d}
                      className={`h-12 rounded border transition-colors duration-200 ${
                        state.failed[d]
                          ? 'border-err/50 bg-err/10 text-muted'
                          : c.kind === 'data'
                            ? 'border-border bg-surface'
                            : 'border-warn/60 bg-warn/15'
                      } ${writing ? 'outline outline-2 outline-dashed outline-text' : reading ? 'outline outline-2 outline-accent' : ''}`}
                    >
                      <span
                        role="img"
                        aria-label={label}
                        title={label}
                        className="flex flex-col items-center leading-tight"
                      >
                        <span className="text-[0.65rem] text-muted">
                          {c.kind === 'data'
                            ? c.lbn === null
                              ? ''
                              : t('cell.short', { lbn: c.lbn })
                            : t(`cell.${c.kind}` as StringKey)}
                        </span>
                        <span
                          className={`text-sm font-semibold ${c.value === null ? '' : 'font-mono'}`}
                        >
                          {c.value === null ? t('disk.blank') : c.value}
                        </span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-[0.7rem] text-muted">{t('legend')}</p>
      <MetricGrid>
        <Metric label={t('st.reads')} value={state.stats.reads} />
        <Metric label={t('st.writes')} value={state.stats.writes} />
        <Metric
          label={t('st.capacity')}
          value={`${Math.round(capacity(state.level, state.disks) * 100)}%`}
        />
        <Metric label={t('st.tolerance')} value={faultTolerance(state.level)} />
        <Metric label={t('st.small')} value={small.reads + small.writes} />
      </MetricGrid>
      <p className="m-0 text-xs text-muted">
        {t('st.last', { r: state.last.reads, w: state.last.writes })}
      </p>
    </div>
  );
}
