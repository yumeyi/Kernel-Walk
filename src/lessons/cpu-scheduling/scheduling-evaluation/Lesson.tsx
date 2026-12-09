import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { procFill } from '@/components/procColor';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import {
  computeDeterministic,
  computeQueueing,
  LIMITS,
  MODES,
  niceTicks,
  type DeterministicInput,
  type EvalMode,
  type QueueingInput,
} from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const METHODS = ['det', 'que', 'sim', 'imp'] as const;

export default function SchedulingEvaluationLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | EvalMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [mode, setMode] = useState<EvalMode>(() => urlMode || initialPreset.mode);
  const [queueing, setQueueing] = useState<QueueingInput>(() => ({ ...initialPreset.queueing }));
  const [deterministic, setDeterministic] = useState<DeterministicInput>(() =>
    structuredClone(initialPreset.deterministic),
  );

  const qRes = useMemo(() => computeQueueing(queueing), [queueing]);
  const dRes = useMemo(() => computeDeterministic(deterministic), [deterministic]);

  const nf = (n: number, d = 2) => n.toLocaleString(locale, { maximumFractionDigits: d });
  // Substituted inputs keep every typed digit (up to 4), and small results keep 3 significant
  // digits, so the shown arithmetic reproduces the shown result (0.1 × 0.05 = 0.005, not 0.01).
  const nIn = (n: number) => nf(n, 4);
  const nOut = (n: number, d = 2) =>
    n !== 0 && Math.abs(n) < 1
      ? n.toLocaleString(locale, { maximumSignificantDigits: 3 })
      : nf(n, d);

  // Editing a value drops the preset from the URL; the mode the preset implied stays in it, so a
  // reload keeps the mode (M-U08-06).
  const dropPreset = () => {
    setActivePreset('');
    setUrlPreset(null);
    setUrlMode(mode === PRESETS[0]!.mode ? null : mode);
  };

  const editQueue = (patch: Partial<QueueingInput>) => {
    dropPreset();
    setQueueing((q) => ({ ...q, ...patch }));
  };

  const editDet = (patch: Partial<DeterministicInput>) => {
    dropPreset();
    setDeterministic((d) => ({ ...d, ...patch }));
  };

  const maxChartY = Math.max(...qRes.curve.map((pt) => pt[1]), qRes.stable ? qRes.wSys : 0, 1);
  const yTicks = niceTicks(maxChartY * 1.15, 5, true);
  const yTop = yTicks[yTicks.length - 1]!;
  const maxBar = Math.max(dRes.fcfs.avgWaiting, dRes.sjf.avgWaiting, dRes.rr.avgWaiting, 1);

  const stage = (
    <div className="flex flex-col gap-4">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => {
          const next = m as EvalMode;
          setMode(next);
          setUrlMode(next);
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />

      {mode === 'queueing' ? (
        <>
          <MetricGrid>
            <Metric label={t('out.littleN')} value={nOut(qRes.littleN)} />
            {/* a server is at most 100 % busy: past 1, ρ is the offered load (L-U08-08) */}
            <Metric
              label={t('out.rho')}
              value={qRes.rho >= 1 ? '≥ 100%' : `${nf(qRes.rho * 100, 1)}%`}
              hint={qRes.rho >= 1 ? t('out.rhoOver', { rho: nf(qRes.rho, 2) }) : undefined}
            />
            <Metric
              label={t('out.wSys')}
              value={qRes.stable ? `${nOut(qRes.wSys, 3)} s` : t('out.unstable')}
            />
            <Metric
              label={t('out.wQueue')}
              value={qRes.stable ? `${nOut(qRes.wQueue, 3)} s` : t('out.unstable')}
            />
          </MetricGrid>

          <div className="grid gap-3 md:grid-cols-2">
            <FormulaView
              caption={t('formula.little')}
              lines={[
                { lhs: 'n', rhs: 'λ × W' },
                { rhs: `${nIn(qRes.lambda)} × ${nIn(qRes.waitSec)}` },
                { rhs: `${nOut(qRes.littleN)}`, result: true },
              ]}
            />
            <FormulaView
              caption={t('formula.mm1')}
              lines={
                qRes.stable
                  ? [
                      { lhs: 'W_sys', rhs: '1 / (μ − λ)' },
                      { rhs: `1 / (${nIn(qRes.mu)} − ${nIn(qRes.lambda)})` },
                      { rhs: `${nOut(qRes.wSys, 3)} s  (L = ${nOut(qRes.lSys)})`, result: true },
                    ]
                  : [
                      { lhs: 'λ', op: '≥', rhs: `μ (${nIn(qRes.lambda)} ≥ ${nIn(qRes.mu)})` },
                      { op: '', rhs: t('formula.unstableNote'), result: true },
                    ]
              }
            />
          </div>

          <ScrollArea label={t('chart.title')} minWidth={minWidthFor(560, 11)}>
            <LineChart
              title={t('chart.title')}
              series={[{ label: t('chart.series'), points: qRes.curve }]}
              x={{
                domain: [0, qRes.mu],
                label: t('chart.x'),
                ticks: niceTicks(qRes.mu, 5),
                format: (v) => nf(v, 2),
              }}
              y={{
                domain: [0, yTop],
                label: t('chart.y'),
                ticks: yTicks,
                format: (v) => nf(v, 2),
              }}
              marker={
                qRes.stable
                  ? {
                      x: qRes.lambda,
                      y: Math.min(qRes.wSys, yTop),
                      label: t('chart.you', { lam: nIn(qRes.lambda) }),
                    }
                  : undefined
              }
              onSelectX={(lam) =>
                editQueue({
                  lambda: Math.max(
                    LIMITS.lambda[0],
                    Math.min(LIMITS.lambda[1], Math.round(lam * 10) / 10),
                  ),
                })
              }
            />
          </ScrollArea>
        </>
      ) : (
        <>
          <MetricGrid>
            {/* the engine also computes the turnaround (= wait + burst here): show it as a hint */}
            <Metric
              label={t('out.fcfsAwt')}
              value={nf(dRes.fcfs.avgWaiting, 2)}
              hint={t('out.tat', { v: nf(dRes.fcfs.avgTurnaround, 2) })}
            />
            <Metric
              label={t('out.sjfAwt')}
              value={nf(dRes.sjf.avgWaiting, 2)}
              hint={t('out.tat', { v: nf(dRes.sjf.avgTurnaround, 2) })}
            />
            <Metric
              label={t('out.rrAwt')}
              value={nf(dRes.rr.avgWaiting, 2)}
              hint={t('out.tat', { v: nf(dRes.rr.avgTurnaround, 2) })}
            />
            <Metric
              label={t('out.best')}
              value={dRes.bestPolicies.map((p) => p.toUpperCase()).join(' = ')}
            />
          </MetricGrid>

          <figure className="m-0">
            <figcaption className="label mb-1">{t('det.barTitle')}</figcaption>
            <ScrollArea
              label={t('det.barTitle')}
              minWidth={minWidthFor(520, 11)}
              className="rounded-lg border border-border bg-surface-2 p-3"
            >
              <svg
                role="img"
                aria-label={t('det.barTitle')}
                viewBox="0 0 520 112"
                className="block h-auto w-full font-mono"
              >
                {[
                  { label: 'FCFS', val: dRes.fcfs.avgWaiting, idx: 0 },
                  { label: 'SJF', val: dRes.sjf.avgWaiting, idx: 1 },
                  { label: `RR (q=${dRes.quantum})`, val: dRes.rr.avgWaiting, idx: 2 },
                ].map((row, i) => {
                  const y = 10 + i * 34;
                  const w = Math.max(4, (row.val / maxBar) * 330);
                  return (
                    <g key={row.label}>
                      <text
                        x={4}
                        y={y + 16}
                        fontSize={11.5}
                        fontWeight={600}
                        fill="rgb(var(--text))"
                      >
                        {row.label}
                      </text>
                      <rect x={92} y={y} width={w} height={22} rx={4} fill={procFill(row.idx)} />
                      <text x={98 + w} y={y + 15} fontSize={11} fill="rgb(var(--muted))">
                        {nf(row.val, 2)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </ScrollArea>
          </figure>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs tabular-nums">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('det.proc')}</th>
                  <th className="px-2 font-medium">{t('det.burst')}</th>
                  <th className="px-2 font-medium">{t('det.wait', { alg: 'FCFS' })}</th>
                  <th className="px-2 font-medium">{t('det.wait', { alg: 'SJF' })}</th>
                  <th className="px-2 font-medium">{t('det.wait', { alg: 'RR' })}</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {dRes.fcfs.perProcess.map((p, i) => (
                  <tr key={p.id} className="border-b border-border/60">
                    <td className="py-1 pr-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm align-middle"
                        style={{ background: procFill(i) }}
                      />{' '}
                      {p.id}
                    </td>
                    <td className="px-2">{p.burst}</td>
                    <td className="px-2">{p.waiting}</td>
                    <td className="px-2">{dRes.sjf.perProcess[i]!.waiting}</td>
                    <td className="px-2">{dRes.rr.perProcess[i]!.waiting}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );

  const inputsPanel = (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1.5">{t('in.presets')}</p>
        <div className="flex flex-col gap-1.5">
          {PRESETS.map((p) => {
            const on = activePreset === p.id && mode === p.mode;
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
                  setMode(p.mode);
                  setUrlPreset(p.id);
                  setUrlMode(null);
                  setQueueing({ ...p.queueing });
                  setDeterministic(structuredClone(p.deterministic));
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'queueing' ? (
        <>
          <NumberSlider
            label={t('in.lambda')}
            value={qRes.lambda}
            min={LIMITS.lambda[0]}
            max={LIMITS.lambda[1]}
            step={0.5}
            onChange={(lambda) => editQueue({ lambda })}
          />
          <NumberSlider
            label={t('in.wait')}
            value={qRes.waitSec}
            min={LIMITS.waitSec[0]}
            max={LIMITS.waitSec[1]}
            step={0.1}
            unit="s"
            onChange={(waitSec) => editQueue({ waitSec })}
          />
          <NumberSlider
            label={t('in.mu')}
            value={qRes.mu}
            min={LIMITS.mu[0]}
            max={LIMITS.mu[1]}
            step={0.5}
            onChange={(mu) => editQueue({ mu })}
          />
        </>
      ) : (
        <>
          <NumberSlider
            label={t('in.quantum')}
            value={dRes.quantum}
            min={LIMITS.quantum[0]}
            max={LIMITS.quantum[1]}
            step={1}
            onChange={(q) => editDet({ quantum: Math.round(q) })}
          />
          <div>
            <div className="mb-1.5 flex items-baseline justify-between gap-2">
              <p className="label m-0">{t('in.bursts')}</p>
              <span className="text-[11px] text-muted">
                {t('in.limit', { min: LIMITS.minProcs, max: LIMITS.maxProcs })}
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              {dRes.bursts.map((b, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="inline-flex w-10 items-center gap-1.5 font-mono text-xs">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: procFill(i) }}
                    />
                    {t('in.proc', { i: i + 1 })}
                  </span>
                  <NumberInput
                    aria-label={t('in.proc', { i: i + 1 })}
                    className="input w-20 py-0.5 text-right font-mono"
                    value={b}
                    min={LIMITS.burst[0]}
                    max={LIMITS.burst[1]}
                    onChange={(val) =>
                      editDet({
                        bursts: dRes.bursts.map((x, j) => (j === i ? val : x)),
                      })
                    }
                  />
                  <button
                    type="button"
                    className="btn py-0.5 text-xs"
                    aria-label={t('in.removeOf', { i: i + 1 })}
                    disabled={dRes.bursts.length <= LIMITS.minProcs}
                    onClick={() =>
                      editDet({
                        bursts: dRes.bursts.filter((_, j) => j !== i),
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
                disabled={dRes.bursts.length >= LIMITS.maxProcs}
                onClick={() =>
                  editDet({
                    bursts: [...dRes.bursts, 6].slice(0, LIMITS.maxProcs),
                  })
                }
              >
                {t('in.add')}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  const methodsPanel = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-1 pr-2 font-medium">{t('meth.method')}</th>
            <th className="py-1 pr-2 font-medium">{t('meth.accuracy')}</th>
            <th className="py-1 pr-2 font-medium">{t('meth.cost')}</th>
            <th className="py-1 font-medium">{t('meth.limit')}</th>
          </tr>
        </thead>
        <tbody>
          {METHODS.map((k) => (
            <tr key={k} className="border-t border-border/60 align-top">
              <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                {t(`meth.${k}` as StringKey)}
              </th>
              <td className="py-1.5 pr-2">{t(`meth.${k}.acc` as StringKey)}</td>
              <td className="py-1.5 pr-2">{t(`meth.${k}.cost` as StringKey)}</td>
              <td className="py-1.5">{t(`meth.${k}.lim` as StringKey)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputsPanel },
        { id: 'methods', label: t('panel.methods'), content: methodsPanel },
      ]}
    />
  );
}
