import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { FormulaView } from '@/components/FormulaView';
import { LineChart } from '@/components/LineChart';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor } from '@/components/scrollLayout';
import { useLessonParam } from '@/components/useLessonParam';
import { Workbench } from '@/components/Workbench';
import { compute, LIMITS, type QuantumInput, type QuantumSegment } from './engine';
import { PRESETS } from './presets';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

function integerTicks(max: number, count = 6): number[] {
  if (max <= 1) return [0, 1];
  const rawStep = Math.max(1, Math.ceil(max / count));
  const out: number[] = [];
  for (let v = 0; v <= max; v += rawStep) out.push(v);
  if (out[out.length - 1] !== max) out.push(max);
  return out;
}

function qTicks(maxQ: number): number[] {
  if (maxQ <= 8) return Array.from({ length: maxQ }, (_, i) => i + 1);
  const step = Math.max(2, Math.ceil(maxQ / 6));
  const ticks = [1];
  for (let q = step; q < maxQ; q += step) ticks.push(q);
  if (ticks[ticks.length - 1] !== maxQ) ticks.push(maxQ);
  return ticks;
}

function ScheduleComparison({
  rrSegments,
  fcfsSegments,
  rrMakespan,
  fcfsMakespan,
  quantum,
  t,
}: {
  rrSegments: QuantumSegment[];
  fcfsSegments: QuantumSegment[];
  rrMakespan: number;
  fcfsMakespan: number;
  quantum: number;
  t: (key: StringKey, params?: Record<string, string | number>) => string;
}) {
  const patternId = useId();
  const { withColon, locale } = useI18n();
  // times as sums of typed costs (0.1, 0.123) carry floating-point noise: show 2 decimals at most
  const nf = (n: number) => n.toLocaleString(locale, { maximumFractionDigits: 2 });
  const maxT = Math.max(rrMakespan, fcfsMakespan, 1);
  const labelW = 78;
  const plotW = 460;
  const W = labelW + plotW + 16;
  const H = 96;
  const sx = (x: number) => labelW + (x / maxT) * plotW;

  const drawRow = (segs: QuantumSegment[], y: number, rowLabel: string) => (
    <g>
      <text
        x={labelW - 8}
        y={y + 17}
        textAnchor="end"
        fontSize={11}
        fontWeight={600}
        fill="rgb(var(--muted))"
      >
        {rowLabel}
      </text>
      {segs.map((s, idx) => {
        const x = sx(s.start);
        const w = Math.max(1.5, sx(s.end) - x);
        if (s.kind === 'cs') {
          return (
            <g key={idx}>
              <rect x={x} y={y} width={w} height={26} rx={2} fill={`url(#${patternId})`} />
              <title>{`${t('gantt.cs')} ${nf(s.start)}–${nf(s.end)}`}</title>
            </g>
          );
        }
        const label = `P${s.proc + 1}`;
        return (
          <g key={idx}>
            <rect
              x={x + 0.5}
              y={y}
              width={Math.max(1, w - 1)}
              height={26}
              rx={3}
              fill={procFill(s.proc)}
            />
            <title>{`${withColon(label)}${nf(s.start)}–${nf(s.end)}`}</title>
            {w >= 20 && (
              <text
                x={x + w / 2}
                y={y + 17}
                textAnchor="middle"
                fontSize={10.5}
                fontWeight={600}
                fill={procInk(s.proc)}
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );

  return (
    <figure className="m-0">
      <figcaption className="label mb-1">{t('gantt.title', { q: quantum })}</figcaption>
      <ScrollArea
        label={t('gantt.title', { q: quantum })}
        minWidth={minWidthFor(W, 10)}
        className="rounded-lg border border-border bg-surface-2 p-2"
      >
        <svg
          role="img"
          aria-label={t('gantt.title', { q: quantum })}
          viewBox={`0 0 ${W} ${H}`}
          className="block h-auto w-full tabular-nums"
        >
          <defs>
            <pattern
              id={patternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" fill="rgb(var(--surface-2))" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="rgb(var(--muted))"
                strokeWidth="2"
                opacity="0.5"
              />
            </pattern>
          </defs>
          {drawRow(rrSegments, 8, t('gantt.rr', { q: quantum }))}
          {drawRow(fcfsSegments, 44, t('gantt.fcfs'))}
          <line x1={labelW} x2={labelW + plotW} y1={78} y2={78} stroke="rgb(var(--border))" />
          {[0, Math.round((maxT / 2) * 10) / 10, maxT].map((tk, i) => (
            <text
              key={i}
              x={sx(tk)}
              y={91}
              textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}
              fontSize={10}
              fill="rgb(var(--muted))"
            >
              {nf(tk)}
            </text>
          ))}
        </svg>
      </ScrollArea>
    </figure>
  );
}

export default function QuantumTradeoffLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState<string>(urlPreset);
  const [input, setInput] = useState<QuantumInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );

  const r = useMemo(() => compute(input), [input]);
  const set = (patch: Partial<QuantumInput>) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const nf = (n: number, digits = 2) => n.toLocaleString(locale, { maximumFractionDigits: digits });

  const maxQ = r.sweep[r.sweep.length - 1]!.quantum;
  const maxTimeY = Math.max(r.fcfs.avgTurnaround, ...r.sweep.map((p) => p.avgTurnaround), 1);
  const maxSwY = Math.max(...r.sweep.map((p) => p.switches), 1);
  const currentPt = r.sweep.find((p) => p.quantum === r.quantum) ?? r.sweep[0]!;
  const withinCount = r.bursts.filter((b) => b <= r.quantum).length;

  const stage = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric
          label={t('out.avgTat')}
          value={nf(r.rr.avgTurnaround)}
          hint={t('out.vsFcfs', { v: nf(r.fcfs.avgTurnaround) })}
        />
        <Metric
          label={t('out.avgResp')}
          value={nf(r.rr.avgResponse)}
          hint={t('out.vsFcfs', { v: nf(r.fcfs.avgResponse) })}
        />
        <Metric
          label={t('out.switches')}
          value={r.rr.switches}
          hint={t('out.overhead', {
            time: nf(r.rr.overheadTime),
            pct: nf(r.rr.overheadPct, 1),
          })}
        />
        <Metric
          label={t('out.util')}
          value={`${nf(r.rr.utilization * 100, 1)}%`}
          hint={t('out.withinQ', { pct: nf(r.rr.burstsWithinQuantumPct, 0) })}
        />
      </MetricGrid>

      <ScheduleComparison
        rrSegments={r.rr.segments}
        fcfsSegments={r.fcfs.segments}
        rrMakespan={r.rr.makespan}
        fcfsMakespan={r.fcfs.makespan}
        quantum={r.quantum}
        t={t}
      />

      <div className="grid gap-3 md:grid-cols-2">
        <FormulaView
          caption={t('formula.util')}
          lines={[
            { lhs: t('formula.utilLhs'), rhs: 'Σburst / (Σburst + switches × cs)' },
            {
              // the cost as typed (e.g. 0.25), so the shown arithmetic gives the shown percentage
              rhs: `${r.rr.totalBurst} / (${r.rr.totalBurst} + ${r.rr.switches} × ${nf(r.contextSwitch, 4)})`,
            },
            {
              rhs: `${nf(r.rr.utilization * 100, 1)}%  ${t('formula.makespan', { v: nf(r.rr.makespan) })}`,
              result: true,
            },
          ]}
        />
        <div>
          <FormulaView
            caption={t('formula.rule')}
            lines={[
              {
                lhs: t('formula.ruleLhs'),
                rhs: t('formula.within', { k: withinCount, n: r.bursts.length, q: r.quantum }),
              },
              {
                op: '=',
                rhs: `${nf(r.rr.burstsWithinQuantumPct, 0)}%`,
              },
              {
                lhs: r.rr.burstsWithinQuantumPct >= 80 ? '✓' : '!',
                op: '',
                rhs: r.rr.burstsWithinQuantumPct >= 80 ? t('formula.ruleOk') : t('formula.ruleLow'),
                result: true,
              },
            ]}
          />
          {/* the reason sits under the box, so the result line fits a half-width column (L-U07-08) */}
          <p className="m-0 mt-1 text-xs text-muted">
            {r.rr.burstsWithinQuantumPct >= 80 ? t('formula.ruleOkWhy') : t('formula.ruleLowWhy')}
          </p>
        </div>
      </div>

      <ScrollArea label={t('chart.tatTitle')} minWidth={minWidthFor(560, 11)}>
        <LineChart
          title={t('chart.tatTitle')}
          series={[
            {
              label: t('chart.tat'),
              points: r.sweep.map((p) => [p.quantum, p.avgTurnaround] as const),
            },
            {
              label: t('chart.resp'),
              points: r.sweep.map((p) => [p.quantum, p.avgResponse] as const),
              dash: '6 3',
            },
          ]}
          x={{
            domain: [1, maxQ],
            label: t('chart.x'),
            ticks: qTicks(maxQ),
            format: (v) => String(Math.round(v)),
          }}
          y={{
            domain: [0, Math.ceil(maxTimeY * 1.15)],
            label: t('chart.y'),
            ticks: integerTicks(Math.ceil(maxTimeY * 1.15)),
            format: (v) => nf(v, 1),
          }}
          refLines={[
            {
              y: r.fcfs.avgTurnaround,
              label: t('chart.fcfsRef', { v: nf(r.fcfs.avgTurnaround) }),
            },
          ]}
          marker={{
            x: r.quantum,
            y: currentPt.avgTurnaround,
            label: t('chart.you', { q: r.quantum }),
          }}
          onSelectX={(q) => set({ quantum: Math.max(1, Math.min(maxQ, Math.round(q))) })}
        />
      </ScrollArea>
      {r.isNonMonotonic && (
        <p className="m-0 text-xs text-accent">
          {t('chart.nonmono', { q: r.bestTurnaroundQ, max: r.sweep.at(-1)!.quantum })}
        </p>
      )}

      <ScrollArea label={t('chart.swTitle')} minWidth={minWidthFor(560, 11)}>
        <LineChart
          title={t('chart.swTitle')}
          series={[
            {
              label: t('chart.swSeries'),
              points: r.sweep.map((p) => [p.quantum, p.switches] as const),
            },
          ]}
          x={{
            domain: [1, maxQ],
            label: t('chart.x'),
            ticks: qTicks(maxQ),
            format: (v) => String(Math.round(v)),
          }}
          y={{
            domain: [0, Math.ceil(maxSwY * 1.15)],
            label: t('chart.swY'),
            ticks: integerTicks(Math.ceil(maxSwY * 1.15)),
            format: (v) => String(Math.round(v)),
          }}
          marker={{
            x: r.quantum,
            y: currentPt.switches,
            label: `${currentPt.switches}`,
          }}
          onSelectX={(q) => set({ quantum: Math.max(1, Math.min(maxQ, Math.round(q))) })}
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
                  setInput(structuredClone(p.input));
                }}
              >
                {tl(p.label)}
              </button>
            );
          })}
        </div>
      </div>

      <NumberSlider
        label={t('in.quantum')}
        value={r.quantum}
        min={LIMITS.quantum[0]}
        max={LIMITS.quantum[1]}
        step={1}
        onChange={(quantum) => set({ quantum: Math.round(quantum) })}
      />

      <NumberSlider
        label={t('in.cs')}
        value={r.contextSwitch}
        min={LIMITS.contextSwitch[0]}
        max={LIMITS.contextSwitch[1]}
        step={0.5}
        onChange={(contextSwitch) => set({ contextSwitch })}
      />

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <p className="label m-0">{t('in.bursts')}</p>
          <span className="text-[11px] text-muted">
            {t('in.burstsLimit', { min: LIMITS.minProcs, max: LIMITS.maxProcs })}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          {r.bursts.map((b, i) => (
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
                  set({
                    bursts: r.bursts.map((x, j) => (j === i ? val : x)),
                  })
                }
              />
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={r.bursts.length <= LIMITS.minProcs}
                aria-label={t('in.removeOf', { i: i + 1 })}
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
            disabled={r.bursts.length >= LIMITS.maxProcs}
            onClick={() =>
              set({
                bursts: [...r.bursts, 6].slice(0, LIMITS.maxProcs),
              })
            }
          >
            {t('in.add')}
          </button>
        </div>
      </div>
    </div>
  );

  const compare = (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs tabular-nums">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="py-1.5 pr-2 font-medium">{t('cmp.proc')}</th>
            <th className="px-2 font-medium">{t('cmp.burst')}</th>
            <th className="px-2 font-medium">{t('cmp.rrTat')}</th>
            <th className="px-2 font-medium">{t('cmp.fcfsTat')}</th>
            <th className="px-2 font-medium">{t('cmp.rrResp')}</th>
            <th className="px-2 font-medium">{t('cmp.fcfsResp')}</th>
          </tr>
        </thead>
        <tbody className="font-mono">
          {r.rr.perProcess.map((p, i) => {
            const fp = r.fcfs.perProcess[i]!;
            return (
              <tr key={p.id} className="border-b border-border/60">
                <td className="py-1.5 pr-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm align-middle"
                    style={{ background: procFill(i) }}
                  />{' '}
                  {p.id}
                </td>
                <td className="px-2">{p.burst}</td>
                <td className="px-2 font-semibold">{nf(p.turnaround, 1)}</td>
                <td className="px-2 text-muted">{nf(fp.turnaround, 1)}</td>
                <td className="px-2">{nf(p.response, 1)}</td>
                <td className="px-2 text-muted">{nf(fp.response, 1)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      panels={[
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'compare', label: t('panel.compare'), content: compare },
      ]}
    />
  );
}
