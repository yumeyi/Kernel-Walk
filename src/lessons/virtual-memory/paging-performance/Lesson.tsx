import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { ScrollArea } from '@/components/ScrollArea';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { budgetOneIn, compute, curve, splitTime, uncappedFaultRate, type EatInput } from './engine';
import { PRESETS, RANGES } from './presets';
import { strings } from './strings';

const DEFAULT_PRESET_ID = PRESETS[0]!.id;
const PRESET_IDS = PRESETS.map((p) => p.id);

export default function PagingPerformanceLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', DEFAULT_PRESET_ID, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [input, setInput] = useState<EatInput>(() => {
    const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
    return initial.input;
  });
  const r = useMemo(() => compute(input), [input]);
  const set = (patch: Partial<EatInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput((i) => ({ ...i, ...patch }));
  };

  const nf = (n: number, digits = 2) => n.toLocaleString(locale, { maximumFractionDigits: digits });
  const time = (ns: number) => {
    const { value, unit } = splitTime(ns);
    return `${nf(value, 3)} ${unit}`;
  };
  const ns = (v: number) => `${nf(v, 1)} ns`;
  const over = r.p / r.maxP;
  const { maNs, pftNs, oneIn, maxSlowdownPct } = input;
  // Fix16 L-U15-05: 1.000002× the budget is not "Over budget by 1×"
  const overText = () => {
    if (over >= 1.05) return t('out.over', { x: nf(over, 1) });
    const pct = nf((over - 1) * 100, 2);
    return t('out.overSlight', { pct: pct === '0' ? '< 0.01' : pct });
  };
  // Fix16 L-U15-04: the two terms and the EAT in one format (ns, 3 decimals), so they add up
  const ns3 = (v: number) => `${nf(v, 3)} ns`;
  const termA = (1 - r.p) * maNs;
  const termB = r.p * pftNs;
  const round3 = (v: number) => Math.round(v * 1000);
  const eatOp = round3(termA) + round3(termB) === round3(r.eatNs) ? '=' : '≈';

  const target = maNs * (1 + maxSlowdownPct / 100);
  // the target can allow more than one fault per access; the engine caps p at 1
  const raw = uncappedFaultRate(maNs, pftNs, maxSlowdownPct / 100);
  const capped = raw > 1;
  const yTicks = [10, 100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8].filter(
    (v) => v >= maNs / 2 && v <= pftNs * 1.2,
  );

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('out.eat')} value={time(r.eatNs)} />
        <Metric
          label={t('out.slowdown')}
          value={t('out.slowdownValue', { x: nf(r.slowdown, 1) })}
        />
        <Metric label={t('out.faultShare')} value={`${nf(r.faultShare * 100, 1)}%`} />
        <Metric
          label={t('out.budget', { pct: maxSlowdownPct })}
          value={
            <span className={over <= 1 ? 'text-ok' : 'text-err'}>
              {over <= 1 ? t('out.ok') : overText()}
            </span>
          }
        />
      </MetricGrid>
      <FormulaView
        caption={t('formula.eat')}
        lines={[
          { lhs: 'EAT', rhs: '(1 − p) × ma + p × pft' },
          { rhs: `(1 − 1/${nf(oneIn, 0)}) × ${ns(maNs)} + 1/${nf(oneIn, 0)} × ${ns(pftNs)}` },
          { rhs: `${ns3(termA)} + ${ns3(termB)}` },
          {
            op: eatOp,
            rhs:
              splitTime(r.eatNs).unit === 'ns'
                ? ns3(r.eatNs)
                : `${ns3(r.eatNs)} ≈ ${time(r.eatNs)}`,
            result: true,
          },
        ]}
      />
      <FormulaView
        caption={t('formula.budget')}
        lines={
          Number.isFinite(r.maxP)
            ? [
                { lhs: 'p', op: '≤', rhs: `(ma × ${maxSlowdownPct}%) / (pft − ma)` },
                {
                  op: '=',
                  rhs: `${nf(maNs * (maxSlowdownPct / 100), 2)} / ${nf(pftNs - maNs, 1)}`,
                },
                capped
                  ? { op: '=', rhs: `${nf(raw, 2)}  →  ${t('out.budgetCapped')}`, result: true }
                  : {
                      op: '≈',
                      rhs: `${r.maxP.toExponential(2)}  →  ${
                        budgetOneIn(r.maxP) === 1
                          ? t('out.budgetValueOne')
                          : t('out.budgetValue', { n: nf(budgetOneIn(r.maxP), 0) })
                      }`,
                      result: true,
                    },
              ]
            : [{ lhs: 'p', op: '', rhs: t('out.budgetNone'), result: true }]
        }
      />
      <ScrollArea label={t('chart.title')} minWidth={LINE_CHART_MIN_WIDTH}>
        <LineChart
          title={t('chart.title')}
          series={[{ label: 'EAT', points: curve(maNs, pftNs) }]}
          x={{
            domain: [1e-8, 1e-1],
            log: true,
            label: t('chart.x'),
            ticks: [1e-8, 1e-7, 1e-6, 1e-5, 1e-4, 1e-3, 1e-2, 1e-1],
            format: (v) => `10${toSup(Math.round(Math.log10(v)))}`,
          }}
          y={{
            domain: [maNs / 2, pftNs * 1.2],
            log: true,
            label: t('chart.y'),
            ticks: yTicks,
            format: (v) => time(v),
          }}
          refLines={[{ y: target, label: `${t('chart.target')} ${time(target)}` }]}
          marker={{
            x: Math.max(1e-8, Math.min(1e-1, r.p)),
            y: r.eatNs,
            label: t('chart.you', { n: nf(oneIn, 0) }),
          }}
          onSelectX={(p) => {
            const nextOneIn = Math.max(
              RANGES.oneIn[0],
              Math.min(RANGES.oneIn[1], Math.round(1 / p)),
            );
            set({ oneIn: nextOneIn });
          }}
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
                className={`btn justify-start text-left text-xs ${
                  on ? 'border-accent bg-accent/10 text-accent' : ''
                }`}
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
        label={t('in.ma')}
        value={maNs}
        min={RANGES.maNs[0]}
        max={RANGES.maNs[1]}
        unit="ns"
        onChange={(v) => set({ maNs: v })}
      />
      <NumberSlider
        label={t('in.pft')}
        value={pftNs / 1000}
        min={RANGES.pftUs[0]}
        max={RANGES.pftUs[1]}
        log
        unit="µs"
        hint={t('in.pftHint')}
        onChange={(v) => set({ pftNs: v * 1000 })}
      />
      <NumberSlider
        label={t('in.oneIn')}
        value={oneIn}
        min={RANGES.oneIn[0]}
        max={RANGES.oneIn[1]}
        log
        integer
        onChange={(v) => set({ oneIn: v })}
      />
      <NumberSlider
        label={t('in.target')}
        value={maxSlowdownPct}
        min={RANGES.target[0]}
        max={RANGES.target[1]}
        unit="%"
        onChange={(v) => set({ maxSlowdownPct: v })}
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

const SUP: Record<string, string> = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};
function toSup(n: number) {
  return String(n).replace(/./g, (c) => SUP[c] ?? c);
}
