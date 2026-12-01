import { useI18n } from '@/i18n/I18nProvider';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { ScrollArea } from '@/components/ScrollArea';
import { ALGORITHMS, LIMITS, anomalyFrames, type Algorithm, type InclusionState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function CurveTable({
  curves,
  algo,
  t,
}: {
  curves: Record<Algorithm, number[]>;
  algo: Algorithm;
  t: T;
}) {
  const { joinList } = useI18n();
  const frames = Array.from({ length: LIMITS.maxFrames }, (_, i) => i + 1);
  return (
    <div>
      <p className="label mb-1" aria-hidden="true">
        {t('table.title')}
      </p>
      <table className="w-full border-collapse text-xs">
        <caption className="sr-only">{t('table.title')}</caption>
        <thead>
          <tr className="text-left text-muted">
            <th className="py-0.5 pr-2 font-medium">{t('table.algo')}</th>
            {frames.map((k) => (
              <th key={k} className="px-1 py-0.5 text-right font-mono font-medium">
                {k}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ALGORITHMS.map((a) => {
            const up = anomalyFrames(curves[a]);
            return (
              <tr
                key={a}
                aria-current={a === algo ? 'true' : undefined}
                className={`border-t border-border/60 ${a === algo ? 'bg-accent/10 font-semibold' : ''}`}
              >
                <th scope="row" className="py-0.5 pr-2 text-left font-medium">
                  {t(`algo.${a}` as StringKey)}
                </th>
                {curves[a].map((v, i) => {
                  const bad = up.includes(i + 1);
                  return (
                    <td
                      key={i}
                      className={`px-1 py-0.5 text-right font-mono ${bad ? 'bg-err/15' : ''}`}
                    >
                      {v}
                      {bad && (
                        <>
                          <span aria-hidden="true"> ▲</span>
                          <span className="sr-only">
                            {' '}
                            ({i === 1 ? t('table.up1') : t('table.up', { n: i })})
                          </span>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="m-0 mt-1 text-xs text-muted">
        {anomalyFrames(curves[algo]).length === 0
          ? t('table.none')
          : t('table.found', { frames: joinList(anomalyFrames(curves[algo])) })}
      </p>
    </div>
  );
}

export function Chart({ curves, t }: { curves: Record<Algorithm, number[]>; t: T }) {
  const firstUp = anomalyFrames(curves.fifo)[0];
  const ymax = Math.max(1, ...ALGORITHMS.flatMap((a) => curves[a]));
  const step = ymax > 20 ? 5 : ymax > 10 ? 2 : 1;
  const yTicks = Array.from({ length: Math.floor(ymax / step) + 2 }, (_, i) => i * step);
  return (
    <ScrollArea label={t('chart.title')} minWidth={LINE_CHART_MIN_WIDTH}>
      <LineChart
        title={t('chart.title')}
        marker={
          firstUp
            ? { x: firstUp, y: curves.fifo[firstUp - 1]!, label: `▲ ${t('algo.fifo')}` }
            : undefined
        }
        series={ALGORITHMS.map((a) => ({
          label: t(`algo.${a}` as StringKey),
          points: curves[a].map((v, i) => [i + 1, v] as const),
          // Not color alone: the policies also differ in line style where the curves overlap.
          dash: a === 'lru' ? '7 4' : a === 'opt' ? '2 3' : undefined,
        }))}
        x={{
          domain: [1, LIMITS.maxFrames],
          label: t('chart.x'),
          ticks: Array.from({ length: LIMITS.maxFrames }, (_, i) => i + 1),
          format: (v) => String(v),
        }}
        y={{
          domain: [0, yTicks.at(-1)!],
          label: t('chart.y'),
          ticks: yTicks,
          format: (v) => String(v),
        }}
      />
    </ScrollArea>
  );
}

function Chips({ pages, missing, t }: { pages: number[]; missing: number[]; t: T }) {
  if (pages.length === 0) return <span className="text-xs text-muted">{t('inc.empty')}</span>;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
      {pages.map((p, i) => (
        <li
          key={p}
          className={`rounded border px-1.5 py-0.5 font-mono text-xs ${
            missing.includes(p)
              ? 'border-err bg-err/15 font-semibold'
              : 'border-border bg-surface-2'
          }`}
        >
          {p}
          {i === 0 && (
            <span className="ml-1 font-sans text-[11px] font-normal text-muted">
              {t('inc.next')}
            </span>
          )}
          {missing.includes(p) && <span className="sr-only"> ({t('inc.missing')})</span>}
          {missing.includes(p) && <span aria-hidden="true"> ✗</span>}
        </li>
      ))}
    </ul>
  );
}

export function InclusionView({ state, t }: { state: InclusionState; t: T }) {
  const k = state.k;
  const col = (
    title: string,
    pages: number[],
    fault: boolean,
    faults: number,
    missing: number[],
  ) => (
    <div className="rounded border border-border p-2">
      <p className="label mb-1 flex items-center justify-between">
        <span>{title}</span>
        {state.index >= 0 && (
          <span className={`rounded px-1 ${fault ? 'bg-warn/25' : 'bg-ok/15'}`}>
            {t(fault ? 'inc.fault' : 'inc.hit')}
          </span>
        )}
      </p>
      <Chips pages={pages} missing={missing} t={t} />
      <p className="m-0 mt-1 text-xs text-muted">{t('inc.faults', { n: faults })}</p>
    </div>
  );
  return (
    <div>
      <p className="label mb-1">
        {t('inc.title')}
        {state.page !== null && (
          <>
            {' '}
            · <span className="font-mono">→ {state.page}</span>
          </>
        )}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {col(
          t('inc.small', { n: k }),
          state.smallOrder,
          state.smallFault,
          state.smallFaults,
          state.violation,
        )}
        {col(t('inc.big', { k1: k + 1 }), state.bigOrder, state.bigFault, state.bigFaults, [])}
      </div>
      <p className="m-0 mt-1 text-xs text-muted">{t('inc.order')}</p>
    </div>
  );
}
