import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { ScrollArea } from '@/components/ScrollArea';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import {
  LIMITS,
  CHART_KB,
  compute,
  curve,
  formatEfficiency,
  normalize,
  sizeForEfficiency,
  type HddInput,
  type Pattern,
} from './engine';
import { Platter } from './Platter';
import { PRESETS } from './presets';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const PATTERNS: Pattern[] = ['random', 'sequential'];

const fmtSize = (kb: number, locale: string) => {
  const nf = (v: number) => v.toLocaleString(locale, { maximumFractionDigits: v < 10 ? 1 : 0 });
  if (kb >= 1024 * 1024) return `${nf(kb / 1024 / 1024)} GB`;
  if (kb >= 1024) return `${nf(kb / 1024)} MB`;
  return `${nf(kb)} KB`;
};

export default function HddLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [raw, setRaw] = useState<HddInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const input = useMemo(() => normalize(raw), [raw]);
  const r = useMemo(() => compute(input), [input]);
  const points = useMemo(() => curve(input), [input]);
  const half = useMemo(() => sizeForEfficiency(input, 0.5), [input]);
  const set = (patch: Partial<HddInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setRaw((x) => ({ ...x, ...patch }));
  };
  const f = (v: number, d = 2) => v.toLocaleString(locale, { maximumFractionDigits: d });
  const ms = (v: number) => `${f(v, v < 1 ? 3 : 2)} ms`;
  const mb = (v: number) => (v < 1 ? `${f(v * 1024, 0)} KB/s` : `${f(v, v < 10 ? 2 : 1)} MB/s`);

  const stage = (
    <div className="flex flex-col gap-4">
      <div className="grid items-center gap-3 sm:grid-cols-[14rem_1fr]">
        <div>
          <Platter rpm={input.rpm} label={t('diagram.label')} />
          <p className="m-0 text-center text-xs text-muted">{t('diagram.note')}</p>
        </div>
        <ul className="m-0 list-none space-y-1 p-0 text-sm text-muted">
          <li>{t('terms.track')}</li>
          <li>{t('terms.sector')}</li>
          <li>{t('terms.cylinder')}</li>
        </ul>
      </div>
      <MetricGrid>
        <Metric label={t('out.access')} value={ms(r.accessMs)} />
        <Metric label={t('out.throughput')} value={mb(r.throughputMBs)} />
        <Metric label={t('out.iops')} value={f(r.iops, r.iops < 100 ? 1 : 0)} />
        <Metric label={t('out.eff')} value={formatEfficiency(r.efficiency, locale)} />
      </MetricGrid>
      <FormulaView
        caption={t('formula.access')}
        lines={[
          {
            lhs: 'T',
            rhs: `${t('formula.seek')} + ${t('formula.rotL')} + ${t('formula.over')} + ${t('formula.xferL')}`,
          },
          {
            op: '=',
            rhs: `${f(r.seekMs)} + ${f(r.rotLatencyMs, 3)} + ${f(r.overheadMs)} + ${f(r.transferMs, 3)} ms`,
          },
          { op: '=', rhs: ms(r.accessMs), result: true },
        ]}
      />
      <FormulaView
        caption={t('formula.rot')}
        lines={[
          { lhs: t('formula.rotL'), rhs: `½ × 60,000 / ${f(input.rpm, 0)} RPM` },
          { op: '=', rhs: `½ × ${f(r.rotationMs, 3)} ms` },
          { op: '=', rhs: `${f(r.rotationMs / 2, 3)} ms`, result: true },
          // sequential access starts right where the head already is
          ...(r.rotLatencyMs === 0 ? [{ op: '' as const, rhs: t('formula.rotSeq') }] : []),
        ]}
      />
      <p className="m-0 text-sm">
        {/* zero seek, rotation and overhead: every size already runs at the media rate */}
        {Number.isFinite(half) && half > 0 ? (
          <>
            {t('half.title')} <b>{fmtSize(half, locale)}</b>
          </>
        ) : (
          t('half.none')
        )}
      </p>
      <ScrollArea label={t('chart.title')} minWidth={LINE_CHART_MIN_WIDTH}>
        <LineChart
          title={t('chart.title')}
          series={[{ label: t('out.throughput'), points }]}
          x={{
            domain: [CHART_KB[0], CHART_KB[1]],
            log: true,
            label: t('chart.x'),
            ticks: [1, 32, 1024, 32768, 1_048_576],
            format: (v) => fmtSize(v, locale),
          }}
          y={{
            domain: [0.01, 400],
            log: true,
            label: t('chart.y'),
            ticks: [0.01, 0.1, 1, 10, 100],
            format: (v) => `${f(v, 2)}`,
          }}
          refLines={[{ y: input.mbps, label: `${t('chart.media')} ${f(input.mbps, 0)} MB/s` }]}
          marker={{
            x: Math.max(CHART_KB[0], Math.min(CHART_KB[1], input.sizeKb)),
            y: Math.min(400, Math.max(0.01, r.throughputMBs)),
            label: t('chart.you'),
          }}
          onSelectX={(kb) => set({ sizeKb: Math.max(LIMITS.sizeKb[0], Math.round(kb * 10) / 10) })}
        />
      </ScrollArea>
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
                className={`btn justify-start text-left text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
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
      <ScenarioTabs
        label={t('in.pattern')}
        value={input.pattern}
        onChange={(id) => set({ pattern: id as Pattern })}
        scenarios={PATTERNS.map((p) => ({
          id: p,
          label: p === 'random' ? t('pattern.random') : t('pattern.sequential'),
        }))}
      />
      <NumberSlider
        label={t('in.rpm')}
        value={input.rpm}
        min={LIMITS.rpm[0]}
        max={LIMITS.rpm[1]}
        step={100}
        unit="RPM"
        onChange={(v) => set({ rpm: v })}
      />
      <NumberSlider
        label={t('in.seek')}
        value={input.seekMs}
        min={LIMITS.seekMs[0]}
        max={LIMITS.seekMs[1]}
        step={0.5}
        unit="ms"
        onChange={(v) => set({ seekMs: v })}
      />
      <NumberSlider
        label={t('in.rate')}
        value={input.mbps}
        min={LIMITS.mbps[0]}
        max={LIMITS.mbps[1]}
        unit="MB/s"
        onChange={(v) => set({ mbps: v })}
      />
      <NumberSlider
        label={t('in.size')}
        value={input.sizeKb}
        min={LIMITS.sizeKb[0]}
        max={LIMITS.sizeKb[1]}
        log
        unit="KB"
        onChange={(v) => set({ sizeKb: v })}
      />
      <NumberSlider
        label={t('in.overhead')}
        value={input.overheadMs}
        min={LIMITS.overheadMs[0]}
        max={LIMITS.overheadMs[1]}
        step={0.05}
        unit="ms"
        onChange={(v) => set({ overheadMs: v })}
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
