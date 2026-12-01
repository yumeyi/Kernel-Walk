import { useI18n } from '@/i18n/I18nProvider';
import { LineChart } from '@/components/LineChart';
import { LINE_CHART_MIN_WIDTH } from '@/components/lineChartSize';
import { ScrollArea } from '@/components/ScrollArea';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { procFill, procInk } from '@/components/procColor';
import {
  CURVE_LIMITS,
  curveCase,
  curvePoints,
  PFF_WINDOW,
  type CurveInput,
  type PffInput,
  type PffState,
  type WsInput,
  type WsState,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const ticksFor = (max: number, count = 5): number[] => {
  const step = Math.max(1, Math.ceil(max / count));
  const out: number[] = [];
  for (let v = 0; v <= max; v += step) out.push(v);
  return out;
};

/* ---------- 1. utilization curve ---------- */

export function CurveView({
  input,
  onChange,
  t,
}: {
  input: CurveInput;
  onChange: (patch: Partial<CurveInput>) => void;
  t: T;
}) {
  const curve = curvePoints(input);
  const { points, peak, fit } = curve;
  const kind = curveCase(curve);
  const u = (peak.util * 100).toFixed(0);
  const maxN = points.length;
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3">
        <NumberSlider
          label={t('curve.memory')}
          value={input.memory}
          min={CURVE_LIMITS.memory[0]}
          max={CURVE_LIMITS.memory[1]}
          step={10}
          unit={t('curve.frames')}
          onChange={(v) => onChange({ memory: v })}
        />
        <NumberSlider
          label={t('curve.wss')}
          value={input.wss}
          min={CURVE_LIMITS.wss[0]}
          max={CURVE_LIMITS.wss[1]}
          unit={t('curve.frames')}
          onChange={(v) => onChange({ wss: v })}
        />
        <NumberSlider
          label={t('curve.blocked')}
          value={input.blockedPct}
          min={CURVE_LIMITS.blockedPct[0]}
          max={CURVE_LIMITS.blockedPct[1]}
          unit={t('curve.pct')}
          onChange={(v) => onChange({ blockedPct: v })}
        />
      </div>
      <ScrollArea label={t('curve.title')} minWidth={LINE_CHART_MIN_WIDTH}>
        <LineChart
          title={t('curve.title')}
          series={[{ label: t('curve.y'), points: points.map((p) => [p.n, p.util] as const) }]}
          x={{
            domain: [1, maxN],
            label: t('curve.x'),
            format: (v) => String(Math.round(v)),
            ticks: ticksFor(maxN).filter((v) => v >= 1),
          }}
          y={{
            domain: [0, 1],
            label: t('curve.y'),
            format: (v) => `${Math.round(v * 100)}%`,
            ticks: [0, 0.25, 0.5, 0.75, 1],
          }}
          marker={{ x: peak.n, y: peak.util, label: t('curve.peak', { n: peak.n }) }}
        />
      </ScrollArea>
      <MetricGrid>
        <Metric label={t('m.peakN')} value={peak.n} />
        <Metric label={t('m.peakU')} value={`${(peak.util * 100).toFixed(0)}%`} />
        <Metric label={t('m.fit')} value={fit} />
      </MetricGrid>
      <p className="m-0 text-sm">
        {kind === 'none'
          ? t('curve.peakInfoNone', { n: peak.n, u })
          : kind === 'allFit'
            ? t('curve.peakInfoAllFit', { n: peak.n, u, fit, max: points.length })
            : kind === 'past'
              ? t('curve.peakInfoPast', { n: peak.n, u, fit })
              : t('curve.peakInfo', { n: peak.n, u, fit })}
      </p>
      <p className="m-0 text-sm font-semibold">{t('curve.trap')}</p>
      <p className="m-0 text-xs text-muted">{t('curve.model')}</p>
    </div>
  );
}

/* ---------- 2. working sets ---------- */

export function WsView({
  input,
  state,
  final,
  t,
}: {
  input: WsInput;
  state: WsState;
  final: WsState;
  t: T;
}) {
  const { withColon } = useI18n();
  const len = final.history.demand.length;
  const maxY = Math.max(input.frames, ...final.history.demand, 1) + 1;
  const series = [
    {
      label: t('ws.demand'),
      color: 'rgb(var(--err))',
      points: final.history.demand.map((d, i) => [i + 1, d] as const),
    },
    ...final.history.wss.map((h, p) => ({
      label: t('ws.proc', { n: p + 1 }),
      color: procFill(p),
      points: h.map((v, i) => [i + 1, v] as const),
    })),
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        {input.procs.map((refs, p) => {
          const snap = state.procs[p]!;
          const lo = Math.max(0, state.time - input.delta);
          return (
            <div key={p} className="rounded-lg border border-border p-2">
              <p className="m-0 mb-1 flex flex-wrap items-center gap-2 text-xs">
                <span
                  className="rounded px-1.5 py-0.5 font-semibold"
                  style={{
                    background: procFill(p),
                    color: procInk(p),
                  }}
                >
                  {t('ws.proc', { n: p + 1 })}
                </span>
                <span>{t('ws.wss', { n: snap.wss })}</span>
                {state.time > refs.length && state.time > 0 && (
                  <span className="text-muted">{t('ws.finished')}</span>
                )}
              </p>
              <ol className="m-0 flex list-none flex-wrap gap-0.5 p-0">
                {refs.map((page, i) => {
                  const inWindow = state.time > 0 && i >= lo && i < state.time;
                  return (
                    <li
                      key={i}
                      className={`min-w-6 rounded px-1 text-center font-mono text-[11px] ${
                        inWindow
                          ? 'bg-accent/25 font-semibold'
                          : i < state.time
                            ? 'text-muted'
                            : 'text-muted/50'
                      } ${i === state.time - 1 ? 'outline outline-2 outline-accent' : ''}`}
                    >
                      {page}
                    </li>
                  );
                })}
              </ol>
              <p className="m-0 mt-1 text-xs text-muted">
                {withColon(t('ws.set'))}
                {/* i18n-ok: set notation {1, 2, 3} */}
                <span className="font-mono text-text">{`{${snap.workingSet.join(', ')}}`}</span>
              </p>
            </div>
          );
        })}
      </div>
      <p
        className={`m-0 rounded-lg border px-3 py-2 text-sm font-semibold ${
          state.overload ? 'border-err/50 bg-err/10 text-err' : 'border-ok/50 bg-ok/10 text-ok'
        }`}
      >
        D = {state.demand} · m = {input.frames} —{' '}
        {state.overload ? t('ws.status.over') : t('ws.status.ok')}
      </p>
      {len > 0 && (
        <ScrollArea label={t('ws.chart')} minWidth={LINE_CHART_MIN_WIDTH}>
          <LineChart
            title={t('ws.chart')}
            series={series}
            x={{
              domain: [1, Math.max(len, 2)],
              label: t('ws.chartX'),
              format: (v) => String(Math.round(v)),
              ticks: ticksFor(len).filter((v) => v >= 1),
            }}
            y={{
              domain: [0, maxY],
              label: t('ws.chartY'),
              format: (v) => String(Math.round(v)),
              ticks: ticksFor(maxY),
            }}
            refLines={[{ y: input.frames, label: t('ws.memory', { frames: input.frames }) }]}
            marker={
              state.time > 0
                ? { x: state.time, y: state.demand, label: `D = ${state.demand}` }
                : undefined
            }
          />
        </ScrollArea>
      )}
    </div>
  );
}

/* ---------- 3. page-fault frequency ---------- */

export function PffView({
  input,
  state,
  final,
  t,
}: {
  input: PffInput;
  state: PffState;
  final: PffState;
  t: T;
}) {
  const len = final.framesHistory.length;
  const shown = state.index + 1;
  return (
    <div className="flex flex-col gap-3">
      <ol className="m-0 flex list-none flex-wrap gap-0.5 p-0" aria-label={t('in.refs')}>
        {input.refs.map((page, i) => {
          const done = i < shown;
          const fault = final.faultHistory[i];
          return (
            <li
              key={i}
              className={`min-w-6 rounded px-1 text-center font-mono text-[11px] ${
                !done ? 'text-muted/50' : fault ? 'bg-err/20 text-err' : 'bg-ok/15 text-ok'
              } ${i === state.index ? 'outline outline-2 outline-accent' : ''}`}
            >
              {page}
              {done && fault && <span className="sr-only"> {t('pff.fault.mark')}</span>}
            </li>
          );
        })}
      </ol>
      <MetricGrid>
        <Metric label={t('pff.alloc')} value={state.frames} />
        <Metric
          label={t('pff.rate', { w: PFF_WINDOW })}
          value={state.rate === null ? t('pff.warm') : `${Math.round(state.rate * 100)}%`}
          hint={`${input.lowerPct}% – ${input.upperPct}%`}
        />
        <Metric label={t('pff.faults')} value={state.faults} />
      </MetricGrid>
      <div>
        <p className="label mb-1">{t('pff.resident')}</p>
        <ol className="m-0 flex list-none flex-wrap gap-1 p-0">
          {state.resident.map((p) => (
            <li key={p} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">
              {p}
            </li>
          ))}
          {Array.from({ length: Math.max(0, state.frames - state.resident.length) }, (_, i) => (
            <li
              key={`free${i}`}
              className="rounded border border-dashed border-border px-1.5 py-0.5 font-mono text-xs text-muted"
            >
              –
            </li>
          ))}
        </ol>
      </div>
      {len > 0 && (
        <ScrollArea label={t('pff.chart')} minWidth={LINE_CHART_MIN_WIDTH}>
          <LineChart
            title={t('pff.chart')}
            series={[
              {
                label: t('pff.alloc'),
                points: final.framesHistory.map((f, i) => [i + 1, f] as const),
              },
            ]}
            x={{
              domain: [1, Math.max(len, 2)],
              label: t('pff.chartX'),
              format: (v) => String(Math.round(v)),
              ticks: ticksFor(len).filter((v) => v >= 1),
            }}
            y={{
              domain: [0, 10],
              label: t('pff.chartY'),
              format: (v) => String(Math.round(v)),
              ticks: [0, 2, 4, 6, 8, 10],
            }}
            marker={
              shown > 0 ? { x: shown, y: state.frames, label: String(state.frames) } : undefined
            }
          />
        </ScrollArea>
      )}
    </div>
  );
}
