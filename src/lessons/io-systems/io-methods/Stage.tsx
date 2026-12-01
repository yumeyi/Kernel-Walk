import { useId, useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { METHODS, type CpuKind, type IoMethod, type IoMethodsState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface StageProps {
  state: IoMethodsState;
  t: T;
  onSelectMethod?: (method: IoMethod) => void;
}

const VIEW_W = 680;
const VIEW_H = 326;
const TRACK_X = 72;
const TRACK_W = 588;
const BAND_X = 4;
const BAND_W = 672;
const BAND_H = 86;
const BAND_GAP = 8;
const FIRST_BAND_Y = 24;
const LANE_H = 22;
const AXIS_Y = 302;

const CPU_FILL: Record<CpuKind, string> = {
  issue: 'rgb(var(--accent))',
  setup: 'rgb(var(--accent))',
  poll: '', // uses diagonal hatch pattern
  isr: 'rgb(var(--err))',
  other: 'rgb(var(--ok) / 0.14)',
};

const CPU_INK: Record<CpuKind, string> = {
  issue: 'rgb(var(--surface))',
  setup: 'rgb(var(--surface))',
  poll: 'rgb(var(--text))',
  isr: 'rgb(var(--surface))',
  other: 'rgb(var(--ok))',
};

function estimateLabelWidth(label: string): number {
  let w = 8;
  for (const ch of label) {
    w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 10.5 : 6.2;
  }
  return w;
}

function computeTicks(maxTime: number): number[] {
  const candidates = [1, 2, 5, 10, 20, 25, 50, 100, 200];
  const step = candidates.find((c) => maxTime / c <= 8) ?? 200;
  const ticks: number[] = [];
  for (let v = 0; v < maxTime; v += step) ticks.push(v);
  if (ticks.length > 1) {
    const last = ticks[ticks.length - 1]!;
    if (((maxTime - last) / maxTime) * TRACK_W < 28) ticks.pop();
  }
  ticks.push(maxTime);
  return ticks;
}

export function Stage({ state, t, onSelectMethod }: StageProps) {
  const uid = useId();
  const { withColon } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const pollPatternId = `${uid}-poll`;
  const clipId = `${uid}-clip`;

  const { comparison, time, method: activeMethod } = state;
  const maxTime = comparison.maxTime;
  const toX = (tick: number) => TRACK_X + (tick / maxTime) * TRACK_W;
  const playX = Math.min(TRACK_X + TRACK_W, toX(time));
  const pillW = 72;
  const pillX = Math.max(TRACK_X, Math.min(TRACK_X + TRACK_W - pillW, playX - pillW / 2));
  const ticks = computeTicks(maxTime);
  useScrollIntoView(box, '[data-current]', [time, activeMethod]);

  const cpuSegLabel = (kind: CpuKind, byteIndex: number | null) => {
    if (kind === 'issue') return t('seg.issue', { b: byteIndex ?? 0 });
    if (kind === 'setup') return t('seg.setup');
    if (kind === 'poll') return t('seg.poll');
    if (kind === 'isr') return t('seg.isr');
    return t('seg.other');
  };

  const renderMethodContent = (m: IoMethod, bandY: number, isGhost: boolean) => {
    const tl = comparison.timelines[m];
    const cpuY = bandY + 24;
    const devY = bandY + 56;
    return (
      <g opacity={isGhost ? 0.22 : 1}>
        {tl.cpu.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = cpuSegLabel(seg.kind, seg.byteIndex);
          const isPoll = seg.kind === 'poll';
          const isOther = seg.kind === 'other';
          return (
            <g key={`c-${idx}`}>
              <rect
                x={x + 0.5}
                y={cpuY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill={isPoll ? `url(#${pollPatternId})` : CPU_FILL[seg.kind]}
                stroke={
                  isPoll
                    ? 'rgb(var(--warn))'
                    : isOther
                      ? 'rgb(var(--ok))'
                      : 'rgb(var(--surface) / 0.35)'
                }
                strokeWidth={1}
                strokeDasharray={isOther ? '3 2' : undefined}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={cpuY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={CPU_INK[seg.kind]}
                >
                  {lbl}
                </text>
              )}
              <title>{`${lbl} (${seg.start}–${seg.end} µs)`}</title>
            </g>
          );
        })}

        {tl.device.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = t('seg.transfer', { b: seg.byteIndex ?? 0 });
          return (
            <g key={`d-${idx}`}>
              <rect
                x={x + 0.5}
                y={devY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill="rgb(var(--p1))"
                stroke="rgb(var(--surface) / 0.4)"
                strokeWidth={1}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={devY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="rgb(var(--ink-on-dark))"
                  className="font-mono"
                >
                  {lbl}
                </text>
              )}
              <title>{`${lbl} (${seg.start}–${seg.end} µs)`}</title>
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea
        ref={box}
        label={t('diagram.label', { maxTime })}
        minWidth={minWidthFor(VIEW_W, 10)}
      >
        <svg
          role="img"
          aria-label={t('diagram.label', { maxTime })}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <pattern
              id={pollPatternId}
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="6" height="6" fill="rgb(var(--warn) / 0.14)" />
              <line
                x1="0"
                y1="0"
                x2="0"
                y2="6"
                stroke="rgb(var(--warn))"
                strokeWidth="1.5"
                opacity="0.3"
              />
            </pattern>
            <clipPath id={clipId}>
              <rect
                x={TRACK_X - 1}
                y={0}
                width={Math.max(0, playX - TRACK_X + 2)}
                height={VIEW_H}
              />
            </clipPath>
          </defs>

          {/* Live playhead timestamp pill */}
          <rect
            data-current=""
            x={pillX}
            y={2}
            width={pillW}
            height={18}
            rx={9}
            fill="rgb(var(--surface-2))"
            stroke="rgb(var(--border))"
          />
          <text
            x={pillX + pillW / 2}
            y={14}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={600}
            fill="rgb(var(--text))"
            className="font-mono"
          >
            {`t = ${time} µs`}
          </text>

          {/* Vertical playhead: drawn under the bands so it never covers their titles */}
          <line
            x1={playX}
            y1={20}
            x2={playX}
            y2={AXIS_Y}
            stroke="rgb(var(--text))"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
          {METHODS.map((m, idx) => {
            const bandY = FIRST_BAND_Y + idx * (BAND_H + BAND_GAP);
            const cpuY = bandY + 24;
            const devY = bandY + 56;
            const tl = comparison.timelines[m];
            const isSelected = m === activeMethod;
            const sum = tl.summary;
            const sumKey = sum.interrupts === 1 ? 'summary.band' : 'summary.bandPlural';

            return (
              <g
                key={m}
                onClick={onSelectMethod ? () => onSelectMethod(m) : undefined}
                className={onSelectMethod ? 'cursor-pointer' : undefined}
              >
                <rect
                  x={BAND_X}
                  y={bandY}
                  width={BAND_W}
                  height={BAND_H}
                  rx={8}
                  fill={isSelected ? 'rgb(var(--accent) / 0.06)' : 'rgb(var(--surface-2) / 0.45)'}
                  stroke={isSelected ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
                  strokeWidth={isSelected ? 1.75 : 1}
                />

                {/* Band header */}
                <text
                  x={14}
                  y={bandY + 16}
                  fontSize={12}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? 'rgb(var(--accent))' : 'rgb(var(--text))'}
                  // a halo in the background colour keeps the playhead line out of the title
                  stroke="rgb(var(--surface))"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {t(`method.${m}` as StringKey)}
                </text>
                <text
                  x={TRACK_X + TRACK_W}
                  y={bandY + 16}
                  textAnchor="end"
                  fontSize={11}
                  fill="rgb(var(--muted))"
                >
                  {t(sumKey, {
                    cpuIo: sum.cpuIoTime,
                    total: sum.totalTime,
                    pct: sum.cpuUtilizationPct,
                    irqs: sum.interrupts,
                  })}
                </text>

                {/* Lane labels & backgrounds */}
                <text
                  x={14}
                  y={cpuY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t('lane.cpu')}
                </text>
                <text
                  x={14}
                  y={devY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t(m === 'dma' ? 'lane.dma' : 'lane.dev')}
                </text>

                <rect
                  x={TRACK_X}
                  y={cpuY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />
                <rect
                  x={TRACK_X}
                  y={devY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />

                {/* Ghosted full timeline */}
                {renderMethodContent(m, bandY, true)}

                {/* Clipped active timeline up to current simulation time */}
                <g clipPath={`url(#${clipId})`}>{renderMethodContent(m, bandY, false)}</g>

                {/* IRQ upward arrows between Dev/DMA lane and CPU lane */}
                {tl.irqTimes.map((irqT, k) => {
                  const ix = toX(irqT);
                  const reached = irqT < time;
                  return (
                    <g key={`irq-${k}`} opacity={reached ? 1 : 0.25}>
                      <line
                        x1={ix}
                        y1={devY}
                        x2={ix}
                        y2={cpuY + LANE_H + 3}
                        stroke="rgb(var(--err))"
                        strokeWidth={1.75}
                      />
                      <polygon
                        points={`${ix},${cpuY + LANE_H} ${ix - 3.5},${cpuY + LANE_H + 5} ${ix + 3.5},${cpuY + LANE_H + 5}`}
                        fill="rgb(var(--err))"
                      />
                      <title>{`${t('seg.irq')} @ ${irqT} µs`}</title>
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Shared time axis */}
          <line
            x1={TRACK_X}
            y1={AXIS_Y}
            x2={TRACK_X + TRACK_W}
            y2={AXIS_Y}
            stroke="rgb(var(--border))"
          />
          <text
            x={TRACK_X - 8}
            y={AXIS_Y + 17}
            textAnchor="end"
            fontSize={10.5}
            fill="rgb(var(--muted))"
            className="font-mono"
          >
            µs
          </text>
          {ticks.map((tick) => {
            const tx = toX(tick);
            return (
              <g key={tick}>
                <line
                  x1={tx}
                  y1={AXIS_Y}
                  x2={tx}
                  y2={AXIS_Y + 4}
                  stroke="rgb(var(--muted))"
                  strokeWidth={1}
                />
                <text
                  x={tx}
                  y={AXIS_Y + 17}
                  textAnchor="middle"
                  fontSize={10.5}
                  fill="rgb(var(--muted))"
                  className="font-mono"
                >
                  {tick}
                </text>
              </g>
            );
          })}
        </svg>
      </ScrollArea>

      {/* Color legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3.5 rounded-sm bg-accent" aria-hidden="true" />
          {t('legend.issue')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-warn bg-warn/25"
            aria-hidden="true"
          />
          {t('legend.poll')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3.5 rounded-sm bg-err" aria-hidden="true" />
          {t('legend.isr')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-ok bg-ok/15"
            aria-hidden="true"
          />
          {t('legend.other')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p1))]"
            aria-hidden="true"
          />
          {t('legend.dev')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-semibold text-err" aria-hidden="true">
            ↑
          </span>
          {t('legend.irq')}
        </span>
      </div>

      {/* Live controller & signal register strip */}
      <div
        role="group"
        aria-label={t('ctrl.label')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('ctrl.label'))}</span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="font-mono text-muted">{t('ctrl.status')}</span>
          <span
            className={`font-mono font-semibold ${
              state.deviceStatus === 'busy'
                ? 'text-warn'
                : state.deviceStatus === 'done'
                  ? 'text-ok'
                  : 'text-text'
            }`}
          >
            {t(`ctrl.status.${state.deviceStatus}` as StringKey)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="font-mono text-muted">{t('ctrl.data')}</span>
          <span className="font-mono font-semibold">
            {/* DMA moves the block itself; nothing passes through the CPU's DATA-OUT register */}
            {state.activeByte === null || activeMethod === 'dma' ? '—' : `B${state.activeByte}`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="font-mono text-muted">{t('ctrl.irq')}</span>
          <span className={`font-semibold ${state.irqLine ? 'text-warn' : 'text-muted font-mono'}`}>
            {t(state.irqLine ? 'ctrl.irq.high' : 'ctrl.irq.low')}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('ctrl.bytes')}</span>
          <span className="font-mono font-semibold tabular-nums">
            {state.bytesCompleted}/{state.comparison.input.bytes}
          </span>
        </span>
        {activeMethod === 'dma' && (
          <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
            <span className="text-muted">{t('ctrl.dmaCount')}</span>
            <span className="font-mono font-semibold tabular-nums">{state.dmaRemaining}</span>
          </span>
        )}
      </div>
    </div>
  );
}
