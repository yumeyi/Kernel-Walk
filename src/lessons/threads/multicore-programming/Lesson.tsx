import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { compute, curves, timeline, type AmdahlInput } from './engine';
import { PRESETS, RANGES } from './presets';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function MulticoreProgrammingLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [input, setInput] = useState<AmdahlInput>(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const r = useMemo(() => compute(input), [input]);
  const c = useMemo(() => curves(r.s), [r.s]);
  const lanes = useMemo(() => timeline(input), [input]);
  const set = (patch: Partial<AmdahlInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput((i) => ({ ...i, ...patch }));
  };
  const nf = (n: number, d = 2) => n.toLocaleString(locale, { maximumFractionDigits: d });
  // The serial fraction as typed (e.g. 0.25 % or 12.34 %), so the substituted formula reproduces
  // the shown speedup.
  const sPct = nf(r.s * 100, 4);
  const sFrac = nf(r.s, 6);
  const pFrac = nf(1 - r.s, 6);
  const hidden = r.cores - lanes.length;

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('out.speedup')} value={t('out.speedupValue', { x: nf(r.speedup) })} />
        <Metric label={t('out.eff')} value={`${nf(r.efficiency * 100, 1)}%`} />
        <Metric
          label={t('out.limit')}
          value={
            Number.isFinite(r.limit) ? t('out.limitValue', { x: nf(r.limit) }) : t('out.limitNone')
          }
        />
        <Metric
          label={t('out.for90')}
          value={
            Number.isFinite(r.coresFor90) ? nf(Math.ceil(r.coresFor90), 0) : t('out.for90None')
          }
        />
        {/* S-threads-02: the scaled-problem view next to Amdahl's fixed-size one */}
        <Metric label={t('out.gus')} value={t('out.speedupValue', { x: nf(r.gustafson) })} />
      </MetricGrid>
      <figure className="m-0" role="img" aria-label={t('timeline.label')}>
        <figcaption className="label mb-1.5">
          {r.cores === 1 ? t('timeline.title1') : t('timeline.title', { n: r.cores })}
        </figcaption>
        <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface-2 p-2 text-xs">
          {lanes.map((l) => (
            <div key={l.core} className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-muted">{t('timeline.core', { i: l.core })}</span>
              <div className="flex h-5 flex-1 overflow-hidden rounded bg-surface">
                {l.core === 0 ? (
                  <div
                    className="bg-warn"
                    style={{ width: `${l.serial}%` }}
                    title={t('timeline.serial')}
                  />
                ) : (
                  <div
                    className="bg-text/10"
                    style={{ width: `${l.idleStart}%` }}
                    title={t('timeline.idle')}
                  />
                )}
                <div
                  className="bg-ok"
                  style={{ width: `${l.parallel}%` }}
                  title={t('timeline.parallel')}
                />
              </div>
            </div>
          ))}
          {hidden > 0 && (
            <p className="m-0 text-muted">
              {hidden === 1 ? t('timeline.more1') : t('timeline.more', { n: hidden })}
            </p>
          )}
          <p className="m-0 flex gap-3 text-muted">
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-warn" />
              {t('timeline.serial')}
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-ok" />
              {t('timeline.parallel')}
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-text/10" />
              {t('timeline.idle')}
            </span>
          </p>
        </div>
      </figure>
      <FormulaView
        caption={t('formula.amdahl')}
        lines={[
          { lhs: 'speedup', rhs: '1 / (S + (1 − S) / N)' },
          { rhs: `1 / (${sFrac} + ${pFrac} / ${r.cores})` },
          { rhs: `${nf(r.speedup, 3)}  (S = ${sPct}%)`, result: true },
        ]}
      />
      <FormulaView
        caption={t('formula.gus')}
        lines={[
          { lhs: 'scaled', rhs: 'N − S × (N − 1)' },
          { rhs: `${r.cores} − ${sFrac} × ${r.cores - 1}` },
          { rhs: nf(r.gustafson, 3), result: true },
        ]}
      />
      {/* LineChart: viewBox 560 wide, 11 px axis text */}
      <ScrollArea label={t('chart.title')} minWidth={minWidthFor(560, 11)}>
        <LineChart
          title={t('chart.title')}
          series={[
            { label: t('chart.amdahl'), points: c.amdahl },
            { label: t('chart.gus'), points: c.gustafson, dash: '6 3' },
            { label: t('chart.ideal'), points: c.ideal, dash: '2 3' },
          ]}
          x={{
            domain: [1, 1024],
            log: true,
            label: t('chart.x'),
            ticks: [1, 4, 16, 64, 256, 1024],
            format: (v) => String(Math.round(v)),
          }}
          y={{
            domain: [1, 1024],
            log: true,
            label: t('chart.y'),
            ticks: [1, 4, 16, 64, 256, 1024],
            format: (v) =>
              `${Number.isInteger(v) || v >= 100 ? Math.round(v) : v.toFixed(v < 10 ? 2 : 1)}×`,
          }}
          marker={{ x: r.cores, y: r.speedup, label: t('chart.you', { n: r.cores }) }}
          onSelectX={(n) =>
            set({ cores: Math.max(RANGES.cores[0], Math.min(RANGES.cores[1], Math.round(n))) })
          }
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
                  setInput(p.input);
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>
      <NumberSlider
        label={t('in.serial')}
        value={input.serialPct}
        min={RANGES.serialPct[0]}
        max={RANGES.serialPct[1]}
        step={0.5}
        unit="%"
        hint={t('in.serialHint')}
        onChange={(v) => set({ serialPct: v })}
      />
      <NumberSlider
        label={t('in.cores')}
        value={input.cores}
        min={RANGES.cores[0]}
        max={RANGES.cores[1]}
        log
        integer
        onChange={(v) => set({ cores: v })}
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
