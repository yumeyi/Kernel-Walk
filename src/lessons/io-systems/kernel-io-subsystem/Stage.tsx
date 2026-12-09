import { useId, useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { minWidthFor, useScrollIntoView } from '@/components/scrollLayout';
import { useI18n } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import {
  BUF_MODES,
  type BufMode,
  type BufferSlotState,
  type KernelIoState,
  type SpoolSegment,
  type SubsysMode,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

interface StageProps {
  state: KernelIoState;
  t: T;
  onSelectMode?: (mode: SubsysMode) => void;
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

function formatSlot(slot: BufferSlotState, t: T): string {
  if (slot.kind === 'empty' || slot.block === null) return t('slot.empty');
  return t(`slot.${slot.kind}` as StringKey, { b: slot.block });
}

function BufferingView({ state, t, onSelectMode }: StageProps) {
  const uid = useId();
  const { withColon } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const clipId = `${uid}-bclip`;

  const VIEW_H = 326;
  const BAND_X = 4;
  const BAND_W = 672;
  const BAND_H = 86;
  const BAND_GAP = 8;
  const FIRST_BAND_Y = 24;
  const LANE_H = 22;
  const AXIS_Y = 302;

  const { comparison, time, mode: activeMode, bufA, bufB, blocksDone } = state;
  const { buffering, input } = comparison;
  const maxTime = buffering.maxTime;
  const toX = (tick: number) => TRACK_X + (tick / maxTime) * TRACK_W;
  const playX = Math.min(TRACK_X + TRACK_W, toX(time));
  const pillW = 72;
  const pillX = Math.max(TRACK_X, Math.min(TRACK_X + TRACK_W - pillW, playX - pillW / 2));
  const ticks = computeTicks(maxTime);
  useScrollIntoView(box, '[data-current]', [time, activeMode]);

  const renderModeSegments = (m: BufMode, bandY: number, isGhost: boolean) => {
    const tl = buffering.timelines[m];
    const devY = bandY + 24;
    const cpuY = bandY + 56;
    return (
      <g opacity={isGhost ? 0.22 : 1}>
        {tl.dev.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = t('seg.block', { i: seg.block });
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
              <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
            </g>
          );
        })}

        {tl.copy.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = t('seg.copy', { i: seg.block });
          return (
            <g key={`c-${idx}`}>
              <rect
                x={x + 0.5}
                y={cpuY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill="rgb(var(--p2))"
                stroke="rgb(var(--surface) / 0.4)"
                strokeWidth={1}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={cpuY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="rgb(var(--ink-on-light))"
                  className="font-mono"
                >
                  {lbl}
                </text>
              )}
              <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
            </g>
          );
        })}

        {tl.proc.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(1, toX(seg.end) - x);
          const lbl = t('seg.proc', { i: seg.block });
          return (
            <g key={`p-${idx}`}>
              <rect
                x={x + 0.5}
                y={cpuY}
                width={Math.max(1, w - 1)}
                height={LANE_H}
                rx={3}
                fill="rgb(var(--ok))"
                stroke="rgb(var(--surface) / 0.4)"
                strokeWidth={1}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={cpuY + LANE_H / 2 + 4}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill="rgb(var(--surface))"
                  className="font-mono"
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
      <ScrollArea ref={box} label={t('diagram.buffering', { maxTime })} minWidth={MIN_W}>
        <svg
          role="img"
          aria-label={t('diagram.buffering', { maxTime })}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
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

          {BUF_MODES.map((m, idx) => {
            const bandY = FIRST_BAND_Y + idx * (BAND_H + BAND_GAP);
            const devY = bandY + 24;
            const cpuY = bandY + 56;
            const sum = buffering.timelines[m].summary;
            const isSelected = m === activeMode;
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
                  {t('summary.buf', {
                    total: sum.totalTime,
                    util: sum.deviceUtilPct,
                    speedup: sum.speedupVsUnbuf,
                  })}
                </text>

                <text
                  x={14}
                  y={devY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t('lane.device')}
                </text>
                <text
                  x={14}
                  y={cpuY + LANE_H / 2 + 4}
                  fontSize={11}
                  fontWeight={600}
                  fill="rgb(var(--muted))"
                >
                  {t('lane.cpu')}
                </text>

                <rect
                  x={TRACK_X}
                  y={devY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />
                <rect
                  x={TRACK_X}
                  y={cpuY}
                  width={TRACK_W}
                  height={LANE_H}
                  rx={3}
                  fill="rgb(var(--surface))"
                  opacity={0.7}
                />

                {renderModeSegments(m, bandY, true)}
                <g clipPath={`url(#${clipId})`}>{renderModeSegments(m, bandY, false)}</g>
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
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p1))]"
            aria-hidden="true"
          />
          {t('legend.dev')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm bg-[rgb(var(--p2))]"
            aria-hidden="true"
          />
          {t('legend.copy')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-3.5 rounded-sm bg-ok" aria-hidden="true" />
          {t('legend.proc')}
        </span>
      </div>

      {/* Live kernel buffer slot strip */}
      <div
        role="group"
        aria-label={t('slot.label')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('slot.label'))}</span>
        {activeMode === 'unbuffered' && <span className="text-muted">{t('slot.none')}</span>}
        {activeMode !== 'unbuffered' && (
          <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
            <span className="font-mono text-muted">{t('slot.a')}</span>
            <span
              className={`font-mono font-semibold ${
                bufA.kind === 'ready'
                  ? 'text-ok'
                  : bufA.kind === 'filling'
                    ? 'text-accent'
                    : bufA.kind === 'copying'
                      ? 'text-warn'
                      : 'text-muted'
              }`}
            >
              {formatSlot(bufA, t)}
            </span>
          </span>
        )}
        {activeMode === 'double' && (
          <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
            <span className="font-mono text-muted">{t('slot.b')}</span>
            <span
              className={`font-mono font-semibold ${
                bufB.kind === 'ready'
                  ? 'text-ok'
                  : bufB.kind === 'filling'
                    ? 'text-accent'
                    : bufB.kind === 'copying'
                      ? 'text-warn'
                      : 'text-muted'
              }`}
            >
              {formatSlot(bufB, t)}
            </span>
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('slot.done')}</span>
          <span className="font-mono font-semibold tabular-nums">
            {blocksDone}/{input.blocks}
          </span>
        </span>
      </div>
    </div>
  );
}

function SpoolingView({ state, t }: StageProps) {
  const uid = useId();
  const { withColon, joinList } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const clipId = `${uid}-sclip`;

  const VIEW_H = 368;
  const AXIS_Y = 344;
  const { comparison, time, spoolQueue, printingJob, jobsPrinted } = state;
  const sp = comparison.spooling;
  const maxTime = sp.maxTime;
  const toX = (tick: number) => TRACK_X + (tick / maxTime) * TRACK_W;
  const playX = Math.min(TRACK_X + TRACK_W, toX(time));
  const pillW = 72;
  const pillX = Math.max(TRACK_X, Math.min(TRACK_X + TRACK_W - pillW, playX - pillW / 2));
  const ticks = computeTicks(maxTime);
  useScrollIntoView(box, '[data-current]', [time]);

  const renderSpoolBand = (
    procs: readonly SpoolSegment[],
    printer: readonly SpoolSegment[],
    bandY: number,
    isGhost: boolean,
  ) => {
    const procsY = bandY + 22;
    const printY = bandY + 54;
    const subH = 8;
    const subGap = 2;
    return (
      <g opacity={isGhost ? 0.22 : 1}>
        {procs.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(2, toX(seg.end) - x);
          const sy = procsY + (seg.job - 1) * (subH + subGap);
          // lock: blocked on the printer itself; wait: queued to write the spool file (own style)
          const isLock = seg.kind === 'lock';
          const isWait = seg.kind === 'wait';
          const lbl = t(
            seg.kind === 'lock'
              ? 'seg.jobLock'
              : seg.kind === 'wait'
                ? 'seg.jobWait'
                : 'seg.jobSpool',
            { j: seg.job },
          );
          return (
            <g key={`p-${idx}`}>
              <rect
                x={x + 0.5}
                y={sy}
                width={Math.max(2, w - 1)}
                height={subH}
                rx={2}
                fill={procFill(seg.job - 1)}
                opacity={isLock || isWait ? 0.65 : 1}
                stroke={
                  isLock
                    ? 'rgb(var(--warn))'
                    : isWait
                      ? 'rgb(var(--muted))'
                      : 'rgb(var(--surface) / 0.4)'
                }
                strokeWidth={1}
                strokeDasharray={isLock ? '3 2' : isWait ? '1 2' : undefined}
              />
              <title>{`${lbl} (${seg.start}–${seg.end} ms)`}</title>
            </g>
          );
        })}

        {printer.map((seg, idx) => {
          const x = toX(seg.start);
          const w = Math.max(2, toX(seg.end) - x);
          const lbl = t('seg.jobPrint', { j: seg.job });
          return (
            <g key={`pr-${idx}`}>
              <rect
                x={x + 0.5}
                y={printY}
                width={Math.max(2, w - 1)}
                height={20}
                rx={3}
                fill={procFill(seg.job - 1)}
                stroke="rgb(var(--surface) / 0.4)"
                strokeWidth={1}
              />
              {!isGhost && w >= estimateLabelWidth(lbl) && (
                <text
                  x={x + w / 2}
                  y={printY + 14}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={600}
                  fill={procInk(seg.job - 1)}
                  className="font-mono"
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
      <ScrollArea ref={box} label={t('diagram.spooling', { maxTime })} minWidth={MIN_W}>
        <svg
          role="img"
          aria-label={t('diagram.spooling', { maxTime })}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="block h-auto w-full select-none"
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={TRACK_X - 1} y={142} width={Math.max(0, playX - TRACK_X + 2)} height={210} />
            </clipPath>
          </defs>

          {/* Top Spooling Pipeline Diagram */}
          <rect
            x={4}
            y={4}
            width={672}
            height={134}
            rx={8}
            fill="rgb(var(--surface-2) / 0.45)"
            stroke="rgb(var(--border))"
          />
          <text
            x={66}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('sp.procTitle')}
          </text>
          <text
            x={252}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('sp.queueTitle')}
          </text>
          <text
            x={444}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('sp.daemonTitle')}
          </text>
          <text
            x={600}
            y={20}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--muted))"
          >
            {t('sp.printerTitle')}
          </text>

          {/* 3 process badges */}
          {[1, 2, 3].map((j, idx) => {
            const py = 32 + idx * 32;
            return (
              <g key={`proc-${j}`}>
                <line
                  x1={114}
                  y1={py + 12}
                  x2={152}
                  y2={72}
                  stroke="rgb(var(--border))"
                  strokeWidth={1.25}
                />
                <rect x={18} y={py} width={96} height={24} rx={5} fill={procFill(j - 1)} />
                <text
                  x={66}
                  y={py + 16}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={procInk(j - 1)}
                  className="font-mono"
                >
                  {t('sp.job', { j })}
                </text>
              </g>
            );
          })}

          {/* Disk Spool Queue */}
          <rect
            x={152}
            y={36}
            width={200}
            height={72}
            rx={8}
            fill="rgb(var(--surface))"
            stroke="rgb(var(--border))"
          />
          {[0, 1, 2].map((slot) => {
            const job = spoolQueue[slot];
            const sx = 164 + slot * 60;
            return (
              <g key={`sq-${slot}`}>
                <rect
                  x={sx}
                  y={50}
                  width={52}
                  height={44}
                  rx={5}
                  fill={job ? procFill(job - 1) : 'rgb(var(--surface-2))'}
                  stroke="rgb(var(--border))"
                />
                <text
                  x={sx + 26}
                  y={76}
                  textAnchor="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill={job ? procInk(job - 1) : 'rgb(var(--muted))'}
                  className="font-mono"
                >
                  {job ? t('sp.job', { j: job }) : '—'}
                </text>
              </g>
            );
          })}

          {/* Arrow Queue -> Daemon */}
          <line x1={352} y1={72} x2={382} y2={72} stroke="rgb(var(--muted))" strokeWidth={1.75} />
          <polygon points="386,72 379,68 379,76" fill="rgb(var(--muted))" />

          {/* Daemon box */}
          <rect
            x={386}
            y={44}
            width={116}
            height={56}
            rx={8}
            fill="rgb(var(--surface))"
            stroke={printingJob ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={1.5}
          />
          <text
            x={444}
            y={76}
            textAnchor="middle"
            fontSize={11}
            fontWeight={600}
            fill="rgb(var(--text))"
            className="font-mono"
          >
            spooler()
          </text>

          {/* Arrow Daemon -> Printer */}
          <line
            x1={502}
            y1={72}
            x2={534}
            y2={72}
            stroke={printingJob ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={1.75}
          />
          <polygon
            points="538,72 531,68 531,76"
            fill={printingJob ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
          />

          {/* Physical Printer box */}
          <rect
            x={538}
            y={44}
            width={124}
            height={56}
            rx={8}
            fill={printingJob ? procFill(printingJob - 1) : 'rgb(var(--surface))'}
            stroke={printingJob ? 'rgb(var(--text) / 0.3)' : 'rgb(var(--border))'}
            strokeWidth={1.5}
          />
          <text
            x={600}
            y={76}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            fill={printingJob ? procInk(printingJob - 1) : 'rgb(var(--muted))'}
            className="font-mono"
          >
            {printingJob ? t('sp.job', { j: printingJob }) : t('sp.idle')}
          </text>

          {/* Timeline pill */}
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

          {/* Band 0: Direct lock */}
          <g>
            <rect
              x={4}
              y={170}
              width={672}
              height={82}
              rx={8}
              fill="rgb(var(--surface-2) / 0.45)"
              stroke="rgb(var(--border))"
            />
            <text x={14} y={185} fontSize={12} fontWeight={600} fill="rgb(var(--text))">
              {t('sp.directBand')}
            </text>
            <text
              x={TRACK_X + TRACK_W}
              y={185}
              textAnchor="end"
              fontSize={11}
              fill="rgb(var(--muted))"
            >
              {t('summary.spDirect', { avg: sp.directAvgWait, done: sp.directPrinterDone })}
            </text>
            <text x={14} y={210} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
              {t('lane.procs')}
            </text>
            <text x={14} y={238} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
              {t('lane.printer')}
            </text>
            <rect
              x={TRACK_X}
              y={192}
              width={TRACK_W}
              height={28}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            <rect
              x={TRACK_X}
              y={224}
              width={TRACK_W}
              height={20}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            {renderSpoolBand(sp.directProcs, sp.directPrinter, 170, true)}
            <g clipPath={`url(#${clipId})`}>
              {renderSpoolBand(sp.directProcs, sp.directPrinter, 170, false)}
            </g>
          </g>

          {/* Band 1: Spooling */}
          <g>
            <rect
              x={4}
              y={258}
              width={672}
              height={82}
              rx={8}
              fill="rgb(var(--accent) / 0.06)"
              stroke="rgb(var(--accent))"
              strokeWidth={1.75}
            />
            <text x={14} y={273} fontSize={12} fontWeight={700} fill="rgb(var(--accent))">
              {t('sp.spoolBand')}
            </text>
            <text
              x={TRACK_X + TRACK_W}
              y={273}
              textAnchor="end"
              fontSize={11}
              fill="rgb(var(--muted))"
            >
              {t('summary.spSpool', { avg: sp.spoolAvgWait, done: sp.spoolPrinterDone })}
            </text>
            <text x={14} y={298} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
              {t('lane.procs')}
            </text>
            <text x={14} y={326} fontSize={11} fontWeight={600} fill="rgb(var(--muted))">
              {t('lane.printer')}
            </text>
            <rect
              x={TRACK_X}
              y={280}
              width={TRACK_W}
              height={28}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            <rect
              x={TRACK_X}
              y={312}
              width={TRACK_W}
              height={20}
              rx={3}
              fill="rgb(var(--surface))"
              opacity={0.7}
            />
            {renderSpoolBand(sp.spoolProcs, sp.spoolPrinter, 258, true)}
            <g clipPath={`url(#${clipId})`}>
              {renderSpoolBand(sp.spoolProcs, sp.spoolPrinter, 258, false)}
            </g>
          </g>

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

          {/* playhead: skips the two band-title rows so it never crosses their text */}
          {(
            [
              [164, 172],
              [189, 261],
              [277, AXIS_Y],
            ] as const
          ).map(([y1, y2]) => (
            <line
              key={y1}
              x1={playX}
              y1={y1}
              x2={playX}
              y2={y2}
              stroke="rgb(var(--text))"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              pointerEvents="none"
            />
          ))}
        </svg>
      </ScrollArea>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
        {[1, 2, 3].map((j) => (
          <span key={j} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-3.5 rounded-sm"
              style={{ backgroundColor: procFill(j - 1) }}
              aria-hidden="true"
            />
            {t('sp.job', { j })}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-dashed border-warn bg-surface-2"
            aria-hidden="true"
          />
          {t('legend.lock')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-3.5 rounded-sm border border-dotted border-muted bg-surface-2"
            aria-hidden="true"
          />
          {t('legend.spoolWait')}
        </span>
      </div>

      {/* Live spool state strip */}
      <div
        role="group"
        aria-label={t('sp.stripLabel')}
        className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-xs"
      >
        <span className="font-semibold text-muted">{withColon(t('sp.stripLabel'))}</span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('sp.queue')}</span>
          <span className="font-semibold">
            {spoolQueue.length === 0 ? '—' : joinList(spoolQueue.map((j) => `P${j}`))}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('sp.printing')}</span>
          <span className="font-mono font-semibold text-accent">
            {printingJob ? `P${printingJob}` : t('sp.idle')}
          </span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('sp.printed')}</span>
          <span className="font-mono font-semibold tabular-nums">{jobsPrinted}/3</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2 py-0.5">
          <span className="text-muted">{t('sp.waitCmp')}</span>
          <span className="font-mono font-semibold text-ok tabular-nums">
            {sp.directAvgWait} → {sp.spoolAvgWait} ms
          </span>
        </span>
      </div>
    </div>
  );
}

function ErrorCacheView({ state, t }: StageProps) {
  const { withColon } = useI18n();
  const { cacheEntries, currentReq, reqStatuses, attemptNum, lastStatus, comparison } = state;
  const maxAttempts = 1 + comparison.input.maxRetries;

  const isHit = state.phase === 'lookup' && lastStatus === 'hit';
  const isInsert = state.phase === 'insert' || (state.phase === 'done' && lastStatus === 'ok');
  const isRetry = lastStatus === 'retry';
  const isEio = lastStatus === 'eio';
  // the last allowed attempt failed (no retry left): shown as an error, not as RETRY
  const isErr = isEio || lastStatus === 'fail';
  const isOk = lastStatus === 'ok' || isHit;
  // a cache lookup is the cache's result; the device only reports while it is being read
  const lookup = state.phase === 'lookup' && (lastStatus === 'hit' || lastStatus === 'miss');
  // The device box shows the device's own result (Fix16 L-U19-04): OK or a sense error on a read
  // step. RETRY is the retry policy's decision and -1 (EIO) what read() returns to the app; those
  // stay in the request log and their own boxes.
  const devResult = state.phase !== 'read' ? null : lastStatus === 'ok' ? 'ok' : 'sense';

  const boxW = 134;
  const boxH = 74;
  const boxY = 30;
  const xs = [18, 188, 358, 528] as const;

  const cacheBorder = isHit || isInsert ? 'rgb(var(--ok))' : 'rgb(var(--border))';
  const retryBorder = isErr
    ? 'rgb(var(--err))'
    : isRetry
      ? 'rgb(var(--warn))'
      : 'rgb(var(--border))';
  const devBorder = isErr
    ? 'rgb(var(--err))'
    : isRetry
      ? 'rgb(var(--warn))'
      : state.phase === 'read'
        ? 'rgb(var(--ok))'
        : 'rgb(var(--border))';

  const statusTone = (st: string) =>
    st === 'hit' || st === 'ok'
      ? 'border-ok/50 bg-ok/15 text-ok'
      : st === 'retry'
        ? 'border-warn/50 bg-warn/15 text-warn'
        : st === 'eio' || st === 'fail'
          ? 'border-err/50 bg-err/15 text-err'
          : st === 'miss'
            ? 'border-accent/50 bg-accent/10 text-accent'
            : 'border-border bg-surface text-muted';

  const reqBlocks = [10, 10, 24] as const;

  return (
    <div className="flex flex-col gap-3">
      <ScrollArea label={t('diagram.errors')} minWidth={MIN_W}>
        <svg
          role="img"
          aria-label={t('diagram.errors')}
          viewBox={`0 0 ${VIEW_W} 142`}
          className="block h-auto w-full select-none"
        >
          <rect
            x={4}
            y={4}
            width={672}
            height={134}
            rx={8}
            fill="rgb(var(--surface-2) / 0.45)"
            stroke="rgb(var(--border))"
          />

          {/* Connectors between boxes */}
          {[0, 1, 2].map((i) => {
            const x1 = xs[i]! + boxW;
            const x2 = xs[i + 1]!;
            const cy = boxY + boxH / 2;
            const activeConn =
              i === 0
                ? state.phase !== 'start'
                : i === 1
                  ? !isHit &&
                    (state.phase === 'read' ||
                      state.phase === 'retry' ||
                      isEio ||
                      lastStatus === 'miss')
                  : state.phase === 'read' || state.phase === 'retry' || isEio;
            const stroke =
              isErr && i > 0
                ? 'rgb(var(--err))'
                : isRetry && i > 0
                  ? 'rgb(var(--warn))'
                  : activeConn
                    ? 'rgb(var(--accent))'
                    : 'rgb(var(--border))';
            return (
              <g key={`conn-${i}`}>
                <line x1={x1} y1={cy} x2={x2 - 5} y2={cy} stroke={stroke} strokeWidth={2} />
                <polygon
                  points={`${x2},${cy} ${x2 - 6},${cy - 4} ${x2 - 6},${cy + 4}`}
                  fill={stroke}
                />
              </g>
            );
          })}

          {/* Box 0: App read() */}
          <rect
            x={xs[0]}
            y={boxY}
            width={boxW}
            height={boxH}
            rx={8}
            fill="rgb(var(--surface))"
            stroke={state.phase !== 'start' ? 'rgb(var(--accent))' : 'rgb(var(--border))'}
            strokeWidth={1.5}
          />
          <text
            x={xs[0] + boxW / 2}
            y={boxY + 26}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('ec.app')}
          </text>
          <text
            x={xs[0] + boxW / 2}
            y={boxY + 48}
            textAnchor="middle"
            fontSize={10.5}
            fill="rgb(var(--muted))"
          >
            {t('ec.req', { n: currentReq + 1, total: 3 })}
          </text>

          {/* Box 1: Kernel Cache */}
          <rect
            x={xs[1]}
            y={boxY}
            width={boxW}
            height={boxH}
            rx={8}
            fill={isHit || isInsert ? 'rgb(var(--ok) / 0.14)' : 'rgb(var(--surface))'}
            stroke={cacheBorder}
            strokeWidth={1.75}
          />
          <text
            x={xs[1] + boxW / 2}
            y={boxY + 26}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('ec.cache')}
          </text>
          <text
            x={xs[1] + boxW / 2}
            y={boxY + 48}
            textAnchor="middle"
            fontSize={10.5}
            fill={cacheEntries.length > 0 ? 'rgb(var(--ok))' : 'rgb(var(--muted))'}
            className={cacheEntries.length > 0 ? 'font-mono' : undefined}
          >
            {lookup && (
              <tspan className="font-sans" fontWeight={700}>
                {`${t(lastStatus === 'hit' ? 'ec.lookup.hit' : 'ec.lookup.miss')} · `}
              </tspan>
            )}
            {cacheEntries.length === 0 ? t('ec.empty') : cacheEntries.map((b) => `#${b}`).join(' ')}
          </text>

          {/* Box 2: Retry policy */}
          <rect
            x={xs[2]}
            y={boxY}
            width={boxW}
            height={boxH}
            rx={8}
            fill={
              isErr
                ? 'rgb(var(--err) / 0.14)'
                : isRetry
                  ? 'rgb(var(--warn) / 0.14)'
                  : 'rgb(var(--surface))'
            }
            stroke={retryBorder}
            strokeWidth={1.75}
          />
          <text
            x={xs[2] + boxW / 2}
            y={boxY + 26}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('ec.retry')}
          </text>
          <text
            x={xs[2] + boxW / 2}
            y={boxY + 48}
            textAnchor="middle"
            fontSize={10.5}
            fill={isErr ? 'rgb(var(--err))' : isRetry ? 'rgb(var(--warn))' : 'rgb(var(--muted))'}
          >
            {attemptNum > 0
              ? t('ec.try', { a: attemptNum, max: maxAttempts })
              : t('ec.maxTry', { max: maxAttempts })}
          </text>

          {/* Box 3: Device / sense */}
          <rect
            x={xs[3]}
            y={boxY}
            width={boxW}
            height={boxH}
            rx={8}
            fill={
              isErr
                ? 'rgb(var(--err) / 0.14)'
                : isRetry
                  ? 'rgb(var(--warn) / 0.14)'
                  : state.phase === 'read' && isOk
                    ? 'rgb(var(--ok) / 0.12)'
                    : 'rgb(var(--surface))'
            }
            stroke={devBorder}
            strokeWidth={1.75}
          />
          <text
            x={xs[3] + boxW / 2}
            y={boxY + 26}
            textAnchor="middle"
            fontSize={11.5}
            fontWeight={700}
            fill="rgb(var(--text))"
          >
            {t('ec.dev')}
          </text>
          <text
            x={xs[3] + boxW / 2}
            y={boxY + 48}
            textAnchor="middle"
            fontSize={10.5}
            fontWeight={700}
            fill={
              devResult === 'sense'
                ? 'rgb(var(--err))'
                : devResult === 'ok'
                  ? 'rgb(var(--ok))'
                  : 'rgb(var(--muted))'
            }
            className="font-mono"
          >
            {devResult === 'ok'
              ? t('ec.status.ok')
              : devResult === 'sense'
                ? t('ec.devSense')
                : '—'}
          </text>
        </svg>
      </ScrollArea>

      {/* Sequential Request & Cache Log */}
      <div
        role="group"
        aria-label={t('ec.logLabel')}
        className="flex flex-col gap-2 rounded-lg border border-border bg-surface-2 p-3 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-muted">{t('ec.logLabel')}</span>
          <span className="text-muted">
            {withColon(t('ec.cacheSlots'))}
            <strong className="font-mono text-text">
              {/* i18n-ok: array literal */}
              {cacheEntries.length === 0 ? '[]' : `[${cacheEntries.join(', ')}]`}
            </strong>
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {reqBlocks.map((blk, idx) => {
            const st = reqStatuses[idx] ?? 'none';
            const active = idx === currentReq && state.phase !== 'start';
            return (
              <div
                key={idx}
                className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 ${
                  active ? 'border-accent bg-surface' : 'border-border bg-surface/70'
                }`}
              >
                <span className="font-medium">{t('ec.reqItem', { n: idx + 1, blk })}</span>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${statusTone(st)}`}
                >
                  {t(`ec.status.${st}` as StringKey)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function Stage({ state, t, onSelectMode }: StageProps) {
  if (state.mode === 'spooling') return <SpoolingView state={state} t={t} />;
  if (state.mode === 'errors') return <ErrorCacheView state={state} t={t} />;
  return <BufferingView state={state} t={t} onSelectMode={onSelectMode} />;
}
