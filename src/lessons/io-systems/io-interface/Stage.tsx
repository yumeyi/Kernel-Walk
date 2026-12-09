import { useId, useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import {
  IO_MODELS,
  type AppSegKind,
  type IoInterfaceState,
  type IoMode,
  type IoModel,
  type KernSegKind,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface StageProps {
  state: IoInterfaceState;
  t: T;
  onSelectMode?: (mode: IoMode) => void;
}

const VIEW_W = 680;
/** Smallest SVG font (segment labels): keeps them at 10 px on a phone, which then scrolls. */
const MIN_W = minWidthFor(VIEW_W, 10);
const TRACK_X = 72;
const TRACK_W = 588;

function estimateLabelWidth(label: string): number {
  let w = 8;
  for (const ch of label) {
    w += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 10.5 : 6.2;
  }
  return w;
}

function computeTicks(maxTime: number): number[] {
  const candidates = [1, 2, 5, 10, 15, 20, 25, 50, 100];
  const step = candidates.find((c) => maxTime / c <= 8) ?? 100;
  const ticks: number[] = [];
  for (let v = 0; v < maxTime; v += step) ticks.push(v);
  if (ticks.length > 1) {
    const last = ticks[ticks.length - 1]!;
    if (((maxTime - last) / maxTime) * TRACK_W < 28) ticks.pop();
  }
  ticks.push(maxTime);
  return ticks;
}

const APP_FILL: Record<AppSegKind, string> = {
  syscall: 'rgb(var(--accent))',
  blocked: '', // diagonal hatch pattern
  'copy-wait': 'rgb(var(--p1))',
  work: 'rgb(var(--ok) / 0.14)',
  idle: 'rgb(var(--surface-2))',
};

const APP_INK: Record<AppSegKind, string> = {
  syscall: 'rgb(var(--surface))',
  blocked: 'rgb(var(--text))',
  'copy-wait': 'rgb(var(--ink-on-dark))',
  work: 'rgb(var(--ok))',
  idle: 'rgb(var(--muted))',
};

const KERN_FILL: Record<KernSegKind, string> = {
  device: 'rgb(var(--p4))',
  copy: 'rgb(var(--p1))',
};

const KERN_INK: Record<KernSegKind, string> = {
  device: 'rgb(var(--ink-on-light))',
  copy: 'rgb(var(--ink-on-dark))',
};

function ModelsView({ state, t, onSelectMode }: StageProps) {
  const uid = useId();
  const { withColon, locale } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const blockPatternId = `${uid}-blk`;
  const clipId = `${uid}-clip`;

  const VIEW_H = 326;
  const BAND_X = 4;
  const BAND_W = 672;
  const BAND_H = 86;
  const BAND_GAP = 8;
  const FIRST_BAND_Y = 24;
  const LANE_H = 22;
  const AXIS_Y = 302;

  const { comparison, time, mode: activeMode } = state;
  const maxTime = comparison.modelsMaxTime;
  const toX = (tick: number) => TRACK_X + (tick / maxTime) * TRACK_W;
  const playX = Math.min(TRACK_X + TRACK_W, toX(time));
  const pillW = 72;
  const pillX = Math.max(TRACK_X, Math.min(TRACK_X + TRACK_W - pillW, playX - pillW / 2));
  const ticks = computeTicks(maxTime);
  useScrollIntoView(box, '[data-current]', [time, activeMode]);

  const appLabel = (k: AppSegKind) => {
    if (k === 'syscall') return t('seg.syscall');
    if (k === 'blocked') return t('seg.blocked');
    if (k === 'copy-wait') return t('seg.copyWait');
    if (k === 'work') return t('seg.work');
    return t('seg.idle');
  };

  const kernLabel = (k: KernSegKind) => (k === 'device' ? t('seg.device') : t('seg.kcopy'));

  const renderContent = (m: IoModel, bandY: number, isGhost: boolean) => {
    const tl = comparison.models[m];
    const appY = bandY + 24;
    const kernY = bandY + 56;
    return (
      <g opacity={isGhost ? 0.22 : 1}>
        {tl.app.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = appLabel(seg.kind);
          const isBlocked = seg.kind === 'blocked';
          const isWork = seg.kind === 'work';
          const isIdle = seg.kind === 'idle';
          return (
            <g key={`a-${idx}`}>
              <rect
                x={x + 0.5}
                y={appY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill={isBlocked ? `url(#${blockPatternId})` : APP_FILL[seg.kind]}
                stroke={
                  isBlocked
                    ? 'rgb(var(--warn))'
                    : isWork
                      ? 'rgb(var(--ok))'
                      : isIdle
                        ? 'rgb(var(--border))'
                        : 'rgb(var(--surface) / 0.35)'
                }
                strokeWidth={1}
                strokeDasharray={isWork || isIdle ? '3 2' : undefined}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={appY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={APP_INK[seg.kind]}
                >
                  {lbl}
                </text>
              )}
              <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
            </g>
          );
        })}

        {tl.kernel.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = kernLabel(seg.kind);
          return (
            <g key={`k-${idx}`}>
              <rect
                x={x + 0.5}
                y={kernY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill={KERN_FILL[seg.kind]}
                stroke="rgb(var(--surface) / 0.35)"
                strokeWidth={1}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={kernY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={KERN_INK[seg.kind]}
                >
                  {lbl}
                </text>
              )}
              <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
            </g>
          );
        })}
      </g>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea ref={box} label={t('diagram.models', { maxTime })} minWidth={MIN_W}>
        <svg
          role="img"
          aria-label={t('diagram.models', { maxTime })}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <pattern
              id={blockPatternId}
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
            {`t = ${time} ms`}
          </text>

          {IO_MODELS.map((m, idx) => {
            const bandY = FIRST_BAND_Y + idx * (BAND_H + BAND_GAP);
            const appY = bandY + 24;
            const kernY = bandY + 56;
            const tl = comparison.models[m];
            const sum = tl.summary;
            const isSelected = m === activeMode;
            const sumKey = sum.syscalls === 1 ? 'summary.model' : 'summary.modelPlural';

            return (
              <g
                key={m}
                onClick={onSelectMode ? () => onSelectMode(m) : undefined}
                className={onSelectMode ? 'cursor-pointer' : undefined}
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

                <text
                  x={14}
                  y={bandY + 16}
                  fontSize={12}
                  fontWeight={isSelected ? 700 : 600}
                  fill={isSelected ? 'rgb(var(--accent))' : 'rgb(var(--text))'}
                >
                  {t(`mode.${m}` as StringKey)}
                </text>
                <text
                  x={TRACK_X + TRACK_W}
                  y={bandY + 16}
                  textAnchor="end"
                  fontSize={11}
                  fill="rgb(var(--muted))"
                >
                  {t(sumKey, {
                    total: sum.totalTime,
                    calls: sum.syscalls,
                    eagain: sum.eagainCount,
                  })}
                </text>

                <text
                  x={14}
                  y={appY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t('lane.app')}
                </text>
                <text
                  x={14}
                  y={kernY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t('lane.kernel')}
                </text>

                <rect
                  x={TRACK_X}
                  y={appY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />
                <rect
                  x={TRACK_X}
                  y={kernY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />

                {renderContent(m, bandY, true)}
                <g clipPath={`url(#${clipId})`}>{renderContent(m, bandY, false)}</g>

                {/* EAGAIN bounce markers */}
                {tl.eagainTimes.map((et, k) => {
                  const ex = toX(et);
                  const reached = et <= time;
                  const cy = appY + LANE_H + 5;
                  return (
                    <g key={`eg-${k}`} opacity={reached ? 1 : 0.25}>
                      <polygon
                        points={`${ex},${cy - 4} ${ex + 4},${cy} ${ex},${cy + 4} ${ex - 4},${cy}`}
                        fill="rgb(var(--err))"
                      />
                      <title>{`${t('seg.eagain')} @ ${et} ms`}</title>
                    </g>
                  );
                })}

                {/* I/O ready / completion arrow */}
                {(() => {
                  const dx = toX(tl.doneTime);
                  const reached = tl.doneTime <= time;
                  return (
                    <g opacity={reached ? 1 : 0.25}>
                      <line
                        x1={dx}
                        y1={kernY}
                        x2={dx}
                        y2={appY + LANE_H + 3}
                        stroke="rgb(var(--ok))"
                        strokeWidth={1.75}
                      />
                      <polygon
                        points={`${dx},${appY + LANE_H} ${dx - 3.5},${appY + LANE_H + 5} ${dx + 3.5},${appY + LANE_H + 5}`}
                        fill="rgb(var(--ok))"
                      />
                      <title>{`${t('seg.done')} @ ${tl.doneTime} ms`}</title>
                    </g>
                  );
                })()}
              </g>
            );
          })}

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
            ms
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
        </svg>
      </ScrollArea>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3.5 rounded-sm bg-accent" aria-hidden="true" />
          {t('legend.syscall')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-warn bg-warn/20"
            aria-hidden="true"
          />
          {t('legend.blocked')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p1))]"
            aria-hidden="true"
          />
          {t('legend.copy')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p4))]"
            aria-hidden="true"
          />
          {t('legend.device')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-ok bg-ok/15"
            aria-hidden="true"
          />
          {t('legend.work')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-border bg-surface-2"
            aria-hidden="true"
          />
          {t('legend.idle')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-semibold text-err" aria-hidden="true">
            ◆
          </span>
          {t('legend.eagain')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="font-semibold text-ok" aria-hidden="true">
            ↑
          </span>
          {t('legend.done')}
        </span>
      </div>

      {/* Live thread & syscall state strip */}
      <div
        role="group"
        aria-label={t('ctrl.label')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('ctrl.label'))}</span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('ctrl.thread')}</span>
          <span
            className={`${locale === 'en' ? 'font-mono ' : ''}font-semibold ${
              state.threadState === 'blocked'
                ? 'text-warn'
                : state.threadState === 'done'
                  ? 'text-ok'
                  : 'text-accent'
            }`}
          >
            {t(`ctrl.thread.${state.threadState}` as StringKey)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('ctrl.ret')}</span>
          <span
            className={`font-mono font-semibold ${
              state.lastReturn === 'eagain'
                ? 'text-err'
                : state.lastReturn === 'bytes'
                  ? 'text-ok'
                  : 'text-text'
            }`}
          >
            {t(`ctrl.ret.${state.lastReturn}` as StringKey)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('ctrl.calls')}</span>
          <span className="font-mono font-semibold tabular-nums">{state.syscallsSoFar}</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('ctrl.work')}</span>
          <span className="font-mono font-semibold tabular-nums">
            {state.appWorkDone}/{comparison.input.appWork} ms
          </span>
        </span>
      </div>
    </div>
  );
}

function VectoredView({ state, t }: StageProps) {
  const uid = useId();
  const { withColon } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const clipId = `${uid}-vclip`;

  const VIEW_H = 342;
  const AXIS_Y = 314;
  const { comparison, time, activeBuffer, buffersGathered } = state;
  const { vectored, input } = comparison;
  const buffers = input.buffers;
  const maxTime = vectored.maxTime;
  const toX = (tick: number) => TRACK_X + (tick / maxTime) * TRACK_W;
  const playX = Math.min(TRACK_X + TRACK_W, toX(time));
  const pillW = 72;
  const pillX = Math.max(TRACK_X, Math.min(TRACK_X + TRACK_W - pillW, playX - pillW / 2));
  const ticks = computeTicks(maxTime);
  useScrollIntoView(box, '[data-current]', [time]);

  // Scatter-gather diagram layout (y = 6 .. 138)
  const diagAreaTop = 26;
  const diagAreaH = 104;
  const gap = 4;
  const boxH = Math.min(20, Math.floor((diagAreaH - gap * (buffers - 1)) / buffers));
  const totalStackH = buffers * boxH + (buffers - 1) * gap;
  const stackStartY = diagAreaTop + Math.max(0, (diagAreaH - totalStackH) / 2);

  const kernelX = 258;
  const kernelW = 158;
  const kernelY = 48;
  const kernelH = 60;

  const streamX = 468;
  const streamW = 192;
  const streamY = 48;
  const streamH = 60;
  const sliceW = (streamW - 16) / buffers;

  const renderTimeline = (
    segs: readonly { kind: 'syscall' | 'copy'; start: number; end: number; bufIndex?: number }[],
    laneY: number,
    laneH: number,
    isGhost: boolean,
  ) => (
    <g opacity={isGhost ? 0.22 : 1}>
      {segs.map((seg, idx) => {
        const x = toX(seg.start);
        const w = Math.max(1, toX(seg.end) - x);
        const isSys = seg.kind === 'syscall';
        const lbl = isSys ? t('seg.syscall') : t('seg.buf', { i: seg.bufIndex ?? 0 });
        return (
          <g key={`v-${idx}`}>
            <rect
              x={x + 0.5}
              y={laneY}
              width={Math.max(1, w - 1)}
              height={laneH}
              rx={3}
              fill={isSys ? 'rgb(var(--accent))' : 'rgb(var(--p1))'}
              stroke="rgb(var(--surface) / 0.4)"
              strokeWidth={1}
            />
            {!isGhost && w >= estimateLabelWidth(lbl) && (
              <text
                x={x + w / 2}
                y={laneY + laneH / 2 + 4}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill={isSys ? 'rgb(var(--surface))' : 'rgb(var(--ink-on-dark))'}
                className={isSys ? undefined : 'font-mono'}
              >
                {lbl}
              </text>
            )}
            <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
          </g>
        );
      })}
    </g>
  );

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea ref={box} label={t('diagram.vectored', { buffers, maxTime })} minWidth={MIN_W}>
        <svg
          role="img"
          aria-label={t('diagram.vectored', { buffers, maxTime })}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={TRACK_X - 1} y={142} width={Math.max(0, playX - TRACK_X + 2)} height={200} />
            </clipPath>
          </defs>

          {/* Top scatter-gather diagram */}
          <rect
            x={4}
            y={4}
            width={672}
            height={134}
            rx={8}
            fill="rgb(var(--surface-2) / 0.45)"
            stroke="rgb(var(--border))"
          />
          <text x={18} y={20} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
            {t('vec.userTitle')}
          </text>
          <text
            x={kernelX + kernelW / 2}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('vec.kernelTitle')}
          </text>
          <text
            x={streamX + streamW / 2}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('vec.streamTitle')}
          </text>

          {Array.from({ length: buffers }, (_, i) => {
            const bx = i % 2 === 0 ? 18 : 38;
            const bw = 136;
            const by = stackStartY + i * (boxH + gap);
            const isCurrent = activeBuffer === i;
            const isDone = i < buffersGathered;
            const portY = kernelY + 8 + ((kernelH - 16) * (i + 0.5)) / buffers;
            return (
              <g key={`iov-${i}`}>
                <line
                  x1={bx + bw}
                  y1={by + boxH / 2}
                  x2={kernelX}
                  y2={portY}
                  stroke={
                    isCurrent
                      ? 'rgb(var(--accent))'
                      : isDone
                        ? 'rgb(var(--ok))'
                        : 'rgb(var(--border))'
                  }
                  strokeWidth={isCurrent || isDone ? 1.75 : 1}
                />
                <rect
                  x={bx}
                  y={by}
                  width={bw}
                  height={boxH}
                  rx={4}
                  fill={
                    isCurrent
                      ? 'rgb(var(--accent) / 0.16)'
                      : isDone
                        ? 'rgb(var(--ok) / 0.14)'
                        : 'rgb(var(--surface))'
                  }
                  stroke={
                    isCurrent
                      ? 'rgb(var(--accent))'
                      : isDone
                        ? 'rgb(var(--ok))'
                        : 'rgb(var(--border))'
                  }
                  strokeWidth={isCurrent ? 1.75 : 1}
                />
                <text
                  x={bx + bw / 2}
                  y={by + boxH / 2 + 3.5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={
                    isCurrent
                      ? 'rgb(var(--accent))'
                      : isDone
                        ? 'rgb(var(--ok))'
                        : 'rgb(var(--text))'
                  }
                  className="font-mono"
                >
                  {t('seg.buf', { i })}
                </text>
              </g>
            );
          })}

          {/* Kernel writev gather box */}
          <rect
            x={kernelX}
            y={kernelY}
            width={kernelW}
            height={kernelH}
            rx={8}
            fill={
              state.phase === 'done'
                ? 'rgb(var(--ok) / 0.14)'
                : state.syscallsSoFar > 0
                  ? 'rgb(var(--accent) / 0.12)'
                  : 'rgb(var(--surface))'
            }
            stroke={
              state.phase === 'done'
                ? 'rgb(var(--ok))'
                : state.syscallsSoFar > 0
                  ? 'rgb(var(--accent))'
                  : 'rgb(var(--border))'
            }
            strokeWidth={1.5}
          />
          <text
            x={kernelX + kernelW / 2}
            y={kernelY + 26}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill="rgb(var(--text))"
            className="font-mono"
          >
            writev(fd, iov, {buffers})
          </text>
          <text
            x={kernelX + kernelW / 2}
            y={kernelY + 44}
            textAnchor="middle"
            fontSize={10}
            fill="rgb(var(--muted))"
          >
            {t('vec.streamSub')}
          </text>

          {/* Arrow kernel -> stream */}
          <line
            x1={kernelX + kernelW}
            y1={kernelY + kernelH / 2}
            x2={streamX - 4}
            y2={streamY + streamH / 2}
            stroke={buffersGathered > 0 ? 'rgb(var(--p1))' : 'rgb(var(--border))'}
            strokeWidth={2}
          />
          <polygon
            points={`${streamX},${streamY + streamH / 2} ${streamX - 6},${streamY + streamH / 2 - 4} ${streamX - 6},${streamY + streamH / 2 + 4}`}
            fill={buffersGathered > 0 ? 'rgb(var(--p1))' : 'rgb(var(--border))'}
          />

          {/* Contiguous output stream */}
          <rect
            x={streamX}
            y={streamY}
            width={streamW}
            height={streamH}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--border))"
          />
          {Array.from({ length: buffers }, (_, i) => {
            const sx = streamX + 8 + i * sliceW;
            const gathered = i < buffersGathered;
            const active = i === activeBuffer;
            return (
              <g key={`out-${i}`}>
                <rect
                  x={sx + 0.5}
                  y={streamY + 14}
                  width={Math.max(1, sliceW - 1)}
                  height={32}
                  rx={3}
                  fill={gathered ? 'rgb(var(--p1))' : 'rgb(var(--surface-2))'}
                  stroke={
                    active
                      ? 'rgb(var(--accent))'
                      : gathered
                        ? 'rgb(var(--surface) / 0.45)'
                        : 'rgb(var(--border))'
                  }
                  strokeWidth={active ? 2 : 1}
                />
                {sliceW >= 24 && (
                  <text
                    x={sx + sliceW / 2}
                    y={streamY + 34}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={600}
                    fill={gathered ? 'rgb(var(--ink-on-dark))' : 'rgb(var(--muted))'}
                    className="font-mono"
                  >
                    {i}
                  </text>
                )}
              </g>
            );
          })}

          {/* Timeline timestamp pill */}
          <rect
            data-current=""
            x={pillX}
            y={146}
            width={pillW}
            height={18}
            rx={9}
            fill="rgb(var(--surface-2))"
            stroke="rgb(var(--border))"
          />
          <text
            x={pillX + pillW / 2}
            y={158}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={600}
            fill="rgb(var(--text))"
            className="font-mono"
          >
            {`t = ${time} ms`}
          </text>

          {/* Band 0: K x write */}
          <g>
            <rect
              x={4}
              y={170}
              width={672}
              height={66}
              rx={8}
              fill="rgb(var(--surface-2) / 0.45)"
              stroke="rgb(var(--border))"
            />
            <text x={14} y={187} fontSize={12} fontWeight={600} fill="rgb(var(--text))">
              {t('lane.sep', { k: buffers })}
            </text>
            <text
              x={TRACK_X + TRACK_W}
              y={187}
              textAnchor="end"
              fontSize={11}
              fill="rgb(var(--muted))"
            >
              {t('summary.vecSep', {
                total: vectored.summary.separateTime,
                calls: vectored.summary.separateSyscalls,
              })}
            </text>
            <rect
              x={TRACK_X}
              y={197}
              width={TRACK_W}
              height={28}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            {renderTimeline(vectored.separate, 197, 28, true)}
            <g clipPath={`url(#${clipId})`}>{renderTimeline(vectored.separate, 197, 28, false)}</g>
          </g>

          {/* Band 1: writev */}
          <g>
            <rect
              x={4}
              y={242}
              width={672}
              height={66}
              rx={8}
              fill="rgb(var(--accent) / 0.06)"
              stroke="rgb(var(--accent))"
              strokeWidth={1.75}
            />
            <text x={14} y={259} fontSize={12} fontWeight={700} fill="rgb(var(--accent))">
              {t('lane.vec')}
            </text>
            <text
              x={TRACK_X + TRACK_W}
              y={259}
              textAnchor="end"
              fontSize={11}
              fill="rgb(var(--muted))"
            >
              {t('summary.vecOne', { total: vectored.summary.vectoredTime })}
            </text>
            <rect
              x={TRACK_X}
              y={269}
              width={TRACK_W}
              height={28}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            {renderTimeline(vectored.vectored, 269, 28, true)}
            <g clipPath={`url(#${clipId})`}>{renderTimeline(vectored.vectored, 269, 28, false)}</g>
          </g>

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
            ms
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

          <line
            x1={playX}
            y1={164}
            x2={playX}
            y2={AXIS_Y}
            stroke="rgb(var(--text))"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        </svg>
      </ScrollArea>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3.5 rounded-sm bg-accent" aria-hidden="true" />
          {t('legend.syscall')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p1))]"
            aria-hidden="true"
          />
          {t('legend.copy')}
        </span>
      </div>

      {/* Vectored state strip */}
      <div
        role="group"
        aria-label={t('vecCtrl.label')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('vecCtrl.label'))}</span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('vecCtrl.active')}</span>
          <span className="font-mono font-semibold text-accent">
            {activeBuffer === null ? '—' : `iov[${activeBuffer}]`}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('vecCtrl.gathered')}</span>
          <span className="font-mono font-semibold tabular-nums">
            {buffersGathered}/{buffers}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('vecCtrl.vecCalls')}</span>
          <span className="font-mono font-semibold text-ok tabular-nums">
            {vectored.summary.vectoredSyscalls}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('vecCtrl.sepCalls')}</span>
          <span className="font-mono font-semibold tabular-nums">
            {vectored.summary.separateSyscalls}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('vecCtrl.atomic')}</span>
          <span className="font-semibold text-ok">{t('vecCtrl.atomicVal')}</span>
        </span>
      </div>
    </div>
  );
}

export function Stage({ state, t, onSelectMode }: StageProps) {
  if (state.mode === 'vectored') {
    return <VectoredView state={state} t={t} />;
  }
  return <ModelsView state={state} t={t} onSelectMode={onSelectMode} />;
}
