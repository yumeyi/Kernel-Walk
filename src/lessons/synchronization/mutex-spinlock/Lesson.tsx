import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScrollArea } from '@/components/ScrollArea';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { costs, curves, fmt, normalize, RANGES, TIMESLICE_US, type LockInput } from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const TICKS = [0.1, 1, 10, 100, 1000, 10000];

export default function MutexSpinlockLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [input, setInput] = useState<LockInput>(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const norm = useMemo(() => normalize(input), [input]);
  const r = useMemo(() => costs(norm), [norm]);
  const c = useMemo(() => curves(norm), [norm]);
  const set = (patch: Partial<LockInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput({ ...norm, ...patch });
  };
  const ratio = r.hybridRatio;

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('out.spin')} value={`${fmt(r.spin)} µs`} />
        <Metric label={t('out.block')} value={`${fmt(r.block)} µs`} />
        <Metric label={t('out.hybrid')} value={`${fmt(r.hybrid)} µs`} />
        <Metric label={t('out.best')} value={t(`best.${r.best}` as StringKey)} />
        {/* with the holder preempted spinning always costs more: 2c is only the hybrid's threshold */}
        <Metric
          label={t(r.hasBreakEven ? 'out.breakEven' : 'out.threshold')}
          value={`${fmt(r.threshold)} µs`}
          hint={r.hasBreakEven ? undefined : t('out.noBreakEven')}
        />
        <Metric label={t('out.ratio')} value={`× ${ratio.toFixed(2)}`} />
      </MetricGrid>
      <FormulaView
        caption={t('formula.title')}
        lines={[
          { lhs: 'c', op: '=', rhs: `${fmt(norm.switchUs)} µs` },
          {
            lhs: t('series.spin'),
            rhs: norm.holderRunning
              ? `${fmt(norm.waitUs)} µs`
              : t('formula.slice', { slice: TIMESLICE_US, v: fmt(r.effectiveWait) }),
          },
          { lhs: t('series.block'), rhs: `2 × ${fmt(norm.switchUs)} = ${fmt(r.block)} µs` },
          {
            lhs: t('series.hybrid'),
            rhs: r.freeInTime
              ? `${fmt(r.effectiveWait)} µs  (≤ 2c = ${fmt(r.threshold)})`
              : `${fmt(r.threshold)} + ${fmt(r.block)} = ${fmt(r.hybrid)} µs`,
            result: true,
          },
          { op: '', rhs: t('formula.hybrid') },
        ]}
      />
      <ScrollArea label={t('chart.title')} minWidth={LINE_CHART_MIN_WIDTH}>
        <LineChart
          title={t('chart.title')}
          series={[
            { label: t('series.spin'), points: c.spin },
            { label: t('series.block'), points: c.block },
            { label: t('series.hybrid'), points: c.hybrid },
          ]}
          x={{
            domain: [RANGES.waitUs[0], RANGES.waitUs[1]],
            log: true,
            label: t('chart.x'),
            ticks: TICKS,
            format: (v) => String(v),
          }}
          y={{
            domain: [RANGES.waitUs[0], RANGES.waitUs[1]],
            log: true,
            label: t('chart.y'),
            ticks: TICKS,
            format: (v) => String(v),
          }}
          marker={{ x: norm.waitUs, y: r.spin, label: t('chart.you', { n: fmt(norm.waitUs) }) }}
          onSelectX={(x) => set({ waitUs: Number(x.toPrecision(3)) })}
        />
      </ScrollArea>
      <p className="m-0 text-xs text-muted">{t('out.unit')}</p>
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-4">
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
                setInput(p.input);
              }}
            >
              {tl(p.label)}
            </button>
          );
        })}
      </div>
      <NumberSlider
        label={t('in.wait')}
        value={norm.waitUs}
        min={RANGES.waitUs[0]}
        max={RANGES.waitUs[1]}
        log
        unit="µs"
        onChange={(v) => set({ waitUs: v })}
      />
      <NumberSlider
        label={t('in.switch')}
        value={norm.switchUs}
        min={RANGES.switchUs[0]}
        max={RANGES.switchUs[1]}
        log
        unit="µs"
        onChange={(v) => set({ switchUs: v })}
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={norm.holderRunning}
          onChange={(e) => set({ holderRunning: e.target.checked })}
        />
        {t('in.holder')}
      </label>
      <p className="m-0 text-xs text-muted">{t('in.holderHint')}</p>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[{ id: 'inputs', label: tg('panel.inputs'), content: inputs }]}
    />
  );
}
