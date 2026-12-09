import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { formatPct, sumSign } from './format';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { DataPathDiagram } from './DataPathDiagram';
import {
  LIMITS,
  PATHS,
  chunkCurve,
  quantizeChunk,
  coalesceCurve,
  compareAllPaths,
  normalize,
  type IoPath,
  type IoPerfInput,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
type ChartView = 'chunk' | 'coalesce';

function buildCpuTicks(yMax: number): number[] {
  const step = yMax <= 150 ? 25 : yMax <= 300 ? 50 : yMax <= 600 ? 100 : 200;
  const ticks: number[] = [];
  for (let v = 0; v <= yMax; v += step) ticks.push(v);
  if (!ticks.includes(100) && 100 < yMax) {
    ticks.push(100);
    ticks.sort((a, b) => a - b);
  }
  return ticks;
}

export default function IoPerformanceLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [path, setPath] = useLessonParam<IoPath>('path', 'read-write', PATHS);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [chartView, setChartView] = useState<ChartView>('chunk');
  const [raw, setRaw] = useState<IoPerfInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );

  const input = useMemo(() => normalize(raw), [raw]);
  const allPaths = useMemo(() => compareAllPaths(input), [input]);
  const r = allPaths[path];

  const updateInput = (patch: Partial<IoPerfInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setRaw((prev) => normalize({ ...prev, ...patch }));
  };

  const nf = (n: number, digits = 1) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  // Values substituted into a formula: enough significant digits (at least 6) that redoing the
  // shown arithmetic gives the shown result (39.0625 ops/s, not a rounded 39).
  const exact = (n: number) =>
    n.toLocaleString(locale, {
      maximumSignificantDigits: Math.min(
        21,
        Math.max(6, Math.floor(Math.log10(Math.abs(n) || 1)) + 1),
      ),
    });
  const pct = (v: number, digits: number) => formatPct(v, digits, locale);

  const formatRate = (mbps: number) =>
    mbps >= 1000 ? `${nf(mbps / 1000, 2)} GB/s` : `${nf(mbps, 0)} MB/s`;

  const refPath: IoPath = path === 'read-write' ? 'sendfile-sg' : 'read-write';
  const activeCurve = useMemo(
    () => (chartView === 'chunk' ? chunkCurve(input, path) : coalesceCurve(input, path)),
    [input, path, chartView],
  );
  const refCurve = useMemo(
    () => (chartView === 'chunk' ? chunkCurve(input, refPath) : coalesceCurve(input, refPath)),
    [input, refPath, chartView],
  );
  const rawPeak = Math.max(...activeCurve.map((p) => p[1]), ...refCurve.map((p) => p[1]), 100);
  const yMax =
    rawPeak <= 120
      ? 125
      : rawPeak <= 300
        ? Math.ceil(rawPeak / 50) * 50
        : Math.min(1200, Math.ceil(rawPeak / 100) * 100);

  const stage = (
    <div className="flex flex-col gap-4">
      <ScenarioTabs
        label={t('path.group')}
        value={path}
        onChange={(id) => setPath(id as IoPath)}
        scenarios={PATHS.map((p) => ({ id: p, label: t(`path.${p}` as StringKey) }))}
      />

      <DataPathDiagram path={path} result={r} t={t} />

      <MetricGrid>
        <Metric
          label={t('out.totalCpu')}
          value={
            <span
              className={r.saturated ? 'text-err' : r.totalCpuPct > 75 ? 'text-warn' : 'text-ok'}
            >
              {pct(r.totalCpuPct, 1)}
            </span>
          }
        />
        <Metric
          label={t('out.maxThroughput')}
          value={formatRate(r.maxThroughputMBs)}
          hint={t('out.maxThroughputHint')}
        />
        {/* a few interrupts a second keep two decimals: 0.61 /s, not "1 /s" (Fix16 L-U19-03) */}
        <Metric label={t('out.irqRate')} value={`${nf(r.irqRate, r.irqRate < 10 ? 2 : 0)} /s`} />
        <Metric label={t('out.coalWait')} value={`${nf(r.avgCoalesceWaitUs, 1)} µs`} />
      </MetricGrid>

      <FormulaView
        caption={t('formula.cpu')}
        lines={[
          {
            lhs: t('formula.cpuLhs'),
            rhs: `${t('formula.swTerm')} + ${t('formula.copyTerm')} + ${t('formula.irqTerm')}`,
          },
          {
            op: '=',
            rhs: `${pct(r.switchCpuPct, 2)} + ${pct(r.copyCpuPct, 2)} + ${pct(r.irqCpuPct, 2)}`,
          },
          {
            op: sumSign([r.switchCpuPct, r.copyCpuPct, r.irqCpuPct], r.totalCpuPct, 2),
            rhs: pct(r.totalCpuPct, 2),
            result: true,
          },
        ]}
      />

      <FormulaView
        caption={t('formula.coal')}
        lines={[
          {
            lhs: t('formula.opsLhs'),
            rhs: `(${exact(input.rateMBs)} × 1,000) / ${exact(input.chunkKB)} = ${exact(r.opsPerSec)} ops/s`,
          },
          {
            lhs: t('formula.irqLhs'),
            rhs: `${exact(r.opsPerSec)} / ${input.coalesce} = ${exact(r.irqRate)} IRQ/s`,
          },
          {
            lhs: t('formula.waitLhs'),
            op: '=',
            rhs: `(${input.coalesce} − 1) × 10⁶ / (2 × ${exact(r.opsPerSec)}) = ${nf(r.avgCoalesceWaitUs, 2)} µs`,
            result: true,
          },
        ]}
      />

      <div className="flex flex-col gap-2">
        <ScenarioTabs
          label={t('chart.modeLabel')}
          value={chartView}
          onChange={(v) => setChartView(v as ChartView)}
          scenarios={[
            { id: 'chunk', label: t('chart.byChunk') },
            { id: 'coalesce', label: t('chart.byCoalesce') },
          ]}
        />
        <ScrollArea
          label={chartView === 'chunk' ? t('chart.titleChunk') : t('chart.titleCoalesce')}
          minWidth={LINE_CHART_MIN_WIDTH}
        >
          <LineChart
            title={chartView === 'chunk' ? t('chart.titleChunk') : t('chart.titleCoalesce')}
            series={[
              { label: t(`path.${path}` as StringKey), points: activeCurve },
              { label: t(`path.${refPath}` as StringKey), points: refCurve, dash: '6 3' },
            ]}
            x={
              chartView === 'chunk'
                ? {
                    domain: [LIMITS.chunkKB[0], LIMITS.chunkKB[1]],
                    log: true,
                    label: t('chart.xChunk'),
                    ticks: [1, 2, 4, 8, 16, 32, 64, 128, 256],
                    format: (v) => `${nf(v, v < 10 ? 1 : 0)}`,
                  }
                : {
                    domain: [LIMITS.coalesce[0], LIMITS.coalesce[1]],
                    log: false,
                    label: t('chart.xCoalesce'),
                    ticks: [1, 8, 16, 24, 32, 40, 48, 56, 64],
                    format: (v) => `${Math.round(v)}`,
                  }
            }
            y={{
              domain: [0, yMax],
              label: t('chart.y'),
              ticks: buildCpuTicks(yMax),
              format: (v) => `${Math.round(v)}%`,
            }}
            refLines={[{ y: 100, label: t('chart.cap100') }]}
            marker={{
              x: chartView === 'chunk' ? input.chunkKB : input.coalesce,
              y: Math.min(yMax, r.totalCpuPct),
              // the y axis stops at 1200%: say so instead of plotting a capped value silently
              label: t(r.totalCpuPct > yMax ? 'chart.youOff' : 'chart.you', {
                v: pct(r.totalCpuPct, 1),
              }),
            }}
            onSelectX={(v) => {
              if (chartView === 'chunk') {
                updateInput({
                  chunkKB: Math.max(
                    LIMITS.chunkKB[0],
                    Math.min(LIMITS.chunkKB[1], quantizeChunk(v)),
                  ),
                });
              } else {
                updateInput({
                  coalesce: Math.max(
                    LIMITS.coalesce[0],
                    Math.min(LIMITS.coalesce[1], Math.round(v)),
                  ),
                });
              }
            }}
          />
        </ScrollArea>
      </div>

      {/* 4-path comparison table */}
      <div className="flex flex-col gap-2">
        <h3 className="label m-0">{t('cmp.heading')}</h3>
        <ScrollArea label={t('cmp.heading')}>
          <div className="inline-block min-w-full rounded-lg border border-border align-top">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-muted">
                  <th className="whitespace-nowrap px-2 py-1.5 font-medium">{t('cmp.col.path')}</th>
                  <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                    {t('cmp.col.sw')}
                  </th>
                  <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                    {t('cmp.col.cpu')}
                  </th>
                  <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                    {t('cmp.col.totalCopy')}
                  </th>
                  <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                    {t('cmp.col.load')}
                  </th>
                  <th className="whitespace-nowrap px-2 py-1.5 text-right font-medium">
                    {t('cmp.col.max')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {PATHS.map((p) => {
                  const row = allPaths[p];
                  const on = p === path;
                  return (
                    <tr
                      key={p}
                      onClick={() => setPath(p)}
                      className={`cursor-pointer border-b border-border last:border-b-0 ${
                        on ? 'bg-accent/10 font-semibold text-accent' : 'hover:bg-surface-2/60'
                      }`}
                    >
                      <td className="whitespace-nowrap px-2 py-1.5">
                        <button
                          type="button"
                          onClick={() => setPath(p)}
                          aria-pressed={on}
                          className="w-full text-left font-mono focus:outline-none focus-visible:underline"
                        >
                          {t(`path.${p}` as StringKey)}
                        </button>
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                        {row.spec.modeSwitches}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                        {row.spec.cpuCopies}
                      </td>
                      <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                        {row.spec.totalCopies}
                      </td>
                      <td
                        className={`px-2 py-1.5 text-right font-mono tabular-nums ${
                          row.saturated ? 'text-err' : ''
                        }`}
                      >
                        {pct(row.totalCpuPct, 1)}
                      </td>
                      <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums">
                        {formatRate(row.maxThroughputMBs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ScrollArea>
      </div>
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1.5">{t('in.presets')}</p>
        <div className="flex flex-col gap-1.5">
          {PRESETS.map((p) => {
            const on = activePreset === p.id;
            return (
              <button
                key={p.id}
                type="button"
                aria-pressed={on}
                className={`btn justify-start text-left text-xs ${
                  on ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
                onClick={() => {
                  setActivePreset(p.id);
                  setUrlPreset(p.id);
                  setRaw(structuredClone(p.input));
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>
      <NumberSlider
        label={t('in.rateMBs')}
        value={input.rateMBs}
        min={LIMITS.rateMBs[0]}
        max={LIMITS.rateMBs[1]}
        log
        integer
        unit="MB/s"
        onChange={(v) => updateInput({ rateMBs: v })}
      />
      <NumberSlider
        label={t('in.chunkKB')}
        value={input.chunkKB}
        min={LIMITS.chunkKB[0]}
        max={LIMITS.chunkKB[1]}
        log
        quantize={quantizeChunk}
        unit="KB"
        onChange={(v) => updateInput({ chunkKB: v })}
      />
      <NumberSlider
        label={t('in.coalesce')}
        value={input.coalesce}
        min={LIMITS.coalesce[0]}
        max={LIMITS.coalesce[1]}
        log
        integer
        hint={t('in.coalesceHint')}
        onChange={(v) => updateInput({ coalesce: v })}
      />
      <NumberSlider
        label={t('in.switchUs')}
        value={input.switchUs}
        min={LIMITS.switchUs[0]}
        max={LIMITS.switchUs[1]}
        step={0.1}
        unit="µs"
        onChange={(v) => updateInput({ switchUs: v })}
      />
      <NumberSlider
        label={t('in.memCopyGBs')}
        value={input.memCopyGBs}
        min={LIMITS.memCopyGBs[0]}
        max={LIMITS.memCopyGBs[1]}
        step={1}
        unit="GB/s"
        onChange={(v) => updateInput({ memCopyGBs: v })}
      />
      <NumberSlider
        label={t('in.irqUs')}
        value={input.irqUs}
        min={LIMITS.irqUs[0]}
        max={LIMITS.irqUs[1]}
        step={0.5}
        unit="µs"
        onChange={(v) => updateInput({ irqUs: v })}
      />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[{ id: 'inputs', label: tg('panel.inputs'), content: inputs }]}
    />
  );
}
