import { Metric, MetricGrid } from '@/components/Metric';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** The stolen table and the attack’s tally. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="px-2 py-1 font-medium">
                {t('col.account')}
              </th>
              <th scope="col" className="px-2 py-1 font-medium">
                {t('col.stored')}
              </th>
              <th scope="col" className="px-2 py-1 font-medium">
                {t('col.result')}
              </th>
            </tr>
          </thead>
          <tbody>
            {state.rows.map((r) => (
              <tr key={r.name} className="border-t border-border/60">
                <th scope="row" className="px-2 py-1.5 text-left font-semibold">
                  {r.name}
                </th>
                <td className="px-2 py-1.5 font-mono text-xs">{r.stored}</td>
                <td
                  className={`px-2 py-1.5 text-xs ${
                    r.status === 'cracked'
                      ? 'font-semibold text-err'
                      : r.status === 'safe'
                        ? 'text-ok'
                        : 'text-muted'
                  }`}
                >
                  {t(`status.${r.status}` as StringKey, { pw: r.password ?? '' })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MetricGrid>
        <Metric label={t('metric.hashes')} value={state.hashes.toLocaleString('en-US')} />
        <Metric label={t('metric.cracked')} value={`${state.cracked} / ${state.rows.length}`} />
        <Metric
          label={t('metric.accessible')}
          value={state.accessible === null ? '…' : String(state.accessible)}
        />
      </MetricGrid>
      <p className="m-0 text-xs text-muted">{t('note.toy')}</p>
    </div>
  );
}
