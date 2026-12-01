import { Metric, MetricGrid } from '@/components/Metric';
import type { Algorithm, Metrics } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));

export function MetricsPanel({
  metrics,
  comparison,
  current,
  t,
}: {
  metrics: Metrics;
  comparison: { algorithm: Algorithm; metrics: Metrics }[];
  current: Algorithm;
  t: T;
}) {
  const best = Math.min(...comparison.map((c) => c.metrics.avgWaiting));
  const maxW = Math.max(...comparison.map((c) => c.metrics.avgWaiting), 1);
  return (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('m.avgWaiting')} value={fmt(metrics.avgWaiting)} />
        <Metric label={t('m.avgTurnaround')} value={fmt(metrics.avgTurnaround)} />
        <Metric label={t('m.avgResponse')} value={fmt(metrics.avgResponse)} />
        <Metric label={t('m.utilization')} value={`${(metrics.utilization * 100).toFixed(1)}%`} />
        <Metric
          label={t('m.throughput')}
          value={`${metrics.throughput.toFixed(3)}${t('m.perUnit')}`}
        />
        <Metric label={t('m.switches')} value={metrics.contextSwitches} />
      </MetricGrid>
      <p className="text-xs text-muted">{t('m.final')}</p>

      <div>
        <p className="label mb-1">{t('m.compare')}</p>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="py-1 font-medium" />
                <th className="py-1 font-medium">{t('m.avgWaiting')}</th>
                <th className="py-1 text-right font-medium">{t('table.turnaround')}</th>
                <th className="py-1 text-right font-medium">{t('table.response')}</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {comparison.map(({ algorithm, metrics: m }) => (
                <tr
                  key={algorithm}
                  className={`border-t border-border/60 ${algorithm === current ? 'bg-accent/10 font-semibold' : ''}`}
                >
                  <td className="whitespace-nowrap py-1 pr-2 text-xs">{t(`short.${algorithm}`)}</td>
                  <td className="w-full py-1 pr-2">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-2 rounded-full bg-accent/70"
                        style={{ width: `${(m.avgWaiting / maxW) * 100}%`, minWidth: 2 }}
                      />
                      <span className="font-mono text-xs">
                        {fmt(m.avgWaiting)}
                        {m.avgWaiting === best && ' ★'}
                      </span>
                    </div>
                  </td>
                  <td className="py-1 text-right font-mono text-xs">{fmt(m.avgTurnaround)}</td>
                  <td className="py-1 pl-2 text-right font-mono text-xs">{fmt(m.avgResponse)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted">{t('m.compareNote')}</p>
      </div>
    </div>
  );
}
