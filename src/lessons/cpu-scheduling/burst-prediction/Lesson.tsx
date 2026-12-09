import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { activeMarks, compute, LIMITS, type BurstInput, type WeightTerm } from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

function niceTicks(max: number, count = 5): number[] {
  const step = Math.max(1, Math.ceil(max / count));
  const out: number[] = [];
  for (let v = 0; v <= max; v += step) out.push(v);
  if (out[out.length - 1] !== max) out.push(max);
  return out;
}

function WeightBars({
  weights,
  k,
  t,
}: {
  weights: WeightTerm[];
  k: number;
  t: (key: StringKey, params?: Record<string, string | number>) => string;
}) {
  const n = weights.length;
  const W = 560;
  const H = 128;
  const padL = 34;
  const padR = 12;
  const padT = 16;
  const padB = 24;
  const iw = W - padL - padR;
  const ih = H - padT - padB;
  const slot = iw / Math.max(n, 1);
  const bw = Math.min(34, slot * 0.68);
  const maxW = Math.max(...weights.map((w) => w.weight), 0.1);
  const { withColon } = useI18n();

  return (
    <figure className="m-0">
      <figcaption className="label mb-1">{t('weights.title', { k })}</figcaption>
      <ScrollArea
        label={t('weights.title', { k })}
        minWidth={minWidthFor(W, 10)}
        className="rounded-lg border border-border bg-surface-2 p-2"
      >
        <svg
          role="img"
          aria-label={t('weights.title', { k })}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full font-mono"
        >
          <line
            x1={padL}
            x2={padL + iw}
            y1={padT + ih}
            y2={padT + ih}
            stroke="rgb(var(--border))"
          />
          {weights.map((w, idx) => {
            const x = padL + idx * slot + (slot - bw) / 2;
            const barH = (w.weight / maxW) * ih;
            const y = padT + ih - barH;
            const label =
              w.kind === 'tau0' ? t('weights.tau0') : t('weights.burst', { i: w.index });
            const pct = Math.round(w.weight * 100);
            return (
              <g key={`${w.kind}-${w.index}`}>
                <rect
                  x={x}
                  y={y}
                  width={bw}
                  height={Math.max(1, barH)}
                  rx={3}
                  fill={w.kind === 'tau0' ? 'rgb(var(--warn))' : 'rgb(var(--accent))'}
                  opacity={w.weight < 0.005 ? 0.35 : 0.85}
                />
                <title>{`${withColon(label)}${(w.weight * 100).toFixed(1)}%`}</title>
                <text
                  x={x + bw / 2}
                  y={Math.max(11, y - 4)}
                  textAnchor="middle"
                  fontSize={10}
                  fill="rgb(var(--muted))"
                >
                  {w.weight === 0 ? '0%' : pct >= 1 ? `${pct}%` : '<1%'}
                </text>
                <text
                  x={x + bw / 2}
                  y={padT + ih + 15}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                >
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </ScrollArea>
    </figure>
  );
}

export default function BurstPredictionLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [input, setInput] = useState<BurstInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const [selectedStep, setSelectedStep] = useState(0);

  const r = useMemo(() => compute(input), [input]);
  const safeStep = Math.max(0, Math.min(r.rows.length - 1, selectedStep));
  const stepRow = r.rows[safeStep]!;
  const k = r.bursts.length;

  const set = (patch: Partial<BurstInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const nf = (n: number, d = 2) => n.toLocaleString(locale, { maximumFractionDigits: d });
  const maxY = Math.ceil(Math.max(...r.bursts, ...r.taus, 10) * 1.15);
  const xTicks = Array.from({ length: k + 1 }, (_, i) => i);
  const tau0Weight = r.weights[0]?.weight ?? 0;

  const halfLifeHint = !Number.isFinite(r.halfLife)
    ? t('out.halfLifeInf')
    : r.halfLife === 0
      ? t('out.halfLifeZero')
      : t('out.halfLife', { n: Number(r.halfLife.toFixed(2)) });

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('out.next', { k })} value={nf(r.nextForecast, 2)} />
        <Metric
          label={t('out.mae')}
          value={nf(r.mae, 2)}
          hint={t('out.rmse', { v: nf(r.rmse, 2) })}
        />
        <Metric label={t('out.weight')} value={nf(r.alpha, 4)} hint={halfLifeHint} />
        <Metric label={t('out.tau0Rem')} value={`${nf(tau0Weight * 100, 1)}%`} />
      </MetricGrid>

      <ScrollArea label={t('chart.title')} minWidth={minWidthFor(560, 11)}>
        <LineChart
          title={t('chart.title')}
          series={[
            {
              label: t('chart.actual'),
              points: r.bursts.map((b, n) => [n, b] as const),
            },
            {
              label: t('chart.pred'),
              points: r.taus.map((tau, n) => [n, tau] as const),
              dash: '6 3',
            },
          ]}
          x={{
            domain: [0, k],
            label: t('chart.x'),
            ticks: xTicks,
            format: (v) => String(Math.round(v)),
          }}
          y={{
            domain: [0, maxY],
            label: t('chart.y'),
            ticks: niceTicks(maxY),
            format: (v) => nf(v, 0),
          }}
          marker={{
            x: safeStep,
            y: stepRow.predicted,
            label: t('chart.marker', { n: safeStep, tau: nf(stepRow.predicted, 1) }),
          }}
          onSelectX={(x) => setSelectedStep(Math.max(0, Math.min(k - 1, Math.round(x))))}
        />
      </ScrollArea>

      <FormulaView
        caption={t('formula.caption', { n: safeStep })}
        lines={[
          {
            lhs: `τ${safeStep + 1}`,
            rhs: `α × t${safeStep} + (1 − α) × τ${safeStep}`,
          },
          {
            // Substituted values keep 4 decimals so they add up to the (rounded) result.
            rhs: `${nf(r.alpha, 4)} × ${stepRow.actual} + ${nf(1 - r.alpha, 4)} × ${nf(stepRow.predicted, 4)}`,
          },
          {
            rhs: `${nf(r.alpha * stepRow.actual, 4)} + ${nf((1 - r.alpha) * stepRow.predicted, 4)}`,
          },
          {
            rhs: nf(stepRow.nextTau, 2),
            result: true,
          },
        ]}
      />

      <WeightBars weights={r.weights} k={k} t={t} />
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
                  setInput(structuredClone(p.input));
                  setSelectedStep(0);
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>

      <NumberSlider
        label={t('in.alpha')}
        value={r.alpha}
        min={LIMITS.alpha[0]}
        max={LIMITS.alpha[1]}
        step={0.05}
        hint={t('in.alphaHint')}
        onChange={(alpha) => set({ alpha })}
      />

      <NumberSlider
        label={t('in.tau0')}
        value={r.tau0}
        min={LIMITS.tau0[0]}
        max={LIMITS.tau0[1]}
        step={1}
        onChange={(tau0) => set({ tau0 })}
      />

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <p className="label m-0">{t('in.bursts')}</p>
          <span className="text-[11px] text-muted">
            {t('in.burstsLimit', { min: LIMITS.minBursts, max: LIMITS.maxBursts })}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          {r.bursts.map((b, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-8 font-mono text-xs text-muted">{t('in.burstItem', { i })}</span>
              <NumberInput
                aria-label={t('in.burstItem', { i })}
                className="input w-20 py-0.5 text-right font-mono"
                value={b}
                min={LIMITS.burst[0]}
                max={LIMITS.burst[1]}
                onChange={(val) =>
                  set({
                    bursts: r.bursts.map((x, j) => (j === i ? val : x)),
                  })
                }
              />
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={r.bursts.length <= LIMITS.minBursts}
                aria-label={t('in.removeOf', { i })}
                onClick={() =>
                  set({
                    bursts: r.bursts.filter((_, j) => j !== i),
                  })
                }
              >
                {t('in.remove')}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn text-xs"
            disabled={r.bursts.length >= LIMITS.maxBursts}
            onClick={() =>
              set({
                bursts: [...r.bursts, 6].slice(0, LIMITS.maxBursts),
              })
            }
          >
            {t('in.add')}
          </button>
        </div>
      </div>
    </div>
  );

  const table = (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-xs text-muted">{t('tbl.hint')}</p>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-1 pr-2 font-medium">{t('tbl.n')}</th>
              <th className="px-2 font-medium">{t('tbl.actual')}</th>
              <th className="px-2 font-medium">{t('tbl.pred')}</th>
              <th className="px-2 font-medium">{t('tbl.err')}</th>
              <th className="px-2 font-medium">{t('tbl.next')}</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {r.rows.map((row) => {
              const active = row.n === safeStep;
              return (
                <tr
                  key={row.n}
                  onClick={() => setSelectedStep(row.n)}
                  className={`cursor-pointer border-b border-border/60 ${
                    active ? 'bg-accent/10 font-semibold text-accent' : 'hover:bg-surface-2'
                  }`}
                >
                  <td className="py-1 pr-2">
                    {/* the row is clickable; this button makes the same choice reachable by keyboard */}
                    <button
                      type="button"
                      aria-pressed={active}
                      aria-label={t('tbl.select', { n: row.n })}
                      className="min-w-[2ch] rounded px-1 text-left font-mono"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedStep(row.n);
                      }}
                    >
                      {row.n}
                    </button>
                  </td>
                  <td className="px-2">{row.actual}</td>
                  <td className="px-2">{nf(row.predicted, 2)}</td>
                  <td className="px-2 text-muted">{nf(row.absError, 2)}</td>
                  <td className="px-2">{nf(row.nextTau, 2)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'table', label: t('panel.table'), content: table },
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={activeMarks(r.alpha)} title="burst_pred.c" />,
        },
      ]}
    />
  );
}
