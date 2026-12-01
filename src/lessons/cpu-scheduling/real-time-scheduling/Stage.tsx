import { useRef } from 'react';
import { GanttChart } from '@/components/GanttChart';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { procFill, procInk } from '@/components/procColor';
import { schedulability, type RtState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const UNIT = 28;
const ROW_H = 26;

export function Stage({
  state,
  onSeek,
  t,
}: {
  state: RtState;
  onSeek: (time: number) => void;
  t: T;
}) {
  const name = (i: number) => state.tasks[i]?.id ?? '?';
  const box = useRef<HTMLDivElement>(null);
  // the timeline scrolls on a phone: keep the current tick in view while stepping
  useScrollIntoView(box, '[data-current]', [state.time]);
  const uStr = state.utilization.toFixed(3);
  const bStr = state.rmBound.toFixed(3);

  let bannerText: string;
  let bannerClass: string;
  const verdict = schedulability(state.mode, state.utilization, state.rmBound);
  if (verdict === 'overloaded') {
    bannerText = t('banner.overloaded', { u: uStr });
    bannerClass = 'border-err/60 bg-err/10 text-err';
  } else if (state.mode === 'rm') {
    if (verdict === 'guaranteed') {
      bannerText = t('banner.rmPass', { u: uStr, b: bStr });
      bannerClass = 'border-ok/60 bg-ok/10 text-ok';
    } else {
      bannerText = t('banner.rmGray', { u: uStr, b: bStr });
      bannerClass = 'border-warn/60 bg-warn/10 text-warn';
    }
  } else {
    bannerText = t('banner.edfOk', { u: uStr });
    bannerClass = 'border-ok/60 bg-ok/10 text-ok';
  }

  const width = Math.max(state.horizon, 1) * UNIT + 16;
  const trackH = state.tasks.length * ROW_H + 14;

  return (
    <div className="flex flex-col gap-3">
      <div className={`rounded-lg border px-3 py-2 text-xs ${bannerClass}`}>
        <p className="m-0 font-medium">{bannerText}</p>
        {state.hyperperiodCapped && (
          <p className="m-0 mt-0.5 opacity-85">{t('banner.capped', { max: state.horizon })}</p>
        )}
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {state.tasks.map((tk) => (
          <div
            key={tk.id}
            className={`rounded-lg border px-2.5 py-1.5 text-xs ${
              // The frame shows only who runs; past misses are a badge below.
              tk.running ? 'border-accent bg-accent/10' : 'border-border bg-surface-2'
            }`}
          >
            <div className="flex items-center justify-between gap-1 font-mono font-semibold">
              <span className="flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: procFill(tk.index) }}
                />
                {tk.id}
              </span>
              <span className="text-[11px] font-normal text-muted">
                {t('stage.taskMeta', { p: tk.period, c: tk.exec })}
              </span>
            </div>
            <p className="m-0 mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-muted">
              <span className="font-mono">
                rem={tk.remaining} · d={tk.deadline ?? '—'}
              </span>
              {tk.missedCount > 0 && (
                <span className="rounded border border-err/60 bg-err/10 px-1 font-semibold text-err">
                  {t('stage.miss')} ×{tk.missedCount}
                </span>
              )}
            </p>
          </div>
        ))}
      </div>

      <div>
        <p className="label mb-1">{t('stage.timeline')}</p>
        <ScrollArea ref={box} label={t('stage.timeline')} className="pb-1">
          <GanttChart
            segments={state.segments}
            total={state.horizon}
            current={state.done ? undefined : state.time}
            onSeek={onSeek}
            labelOf={name}
            title={t('stage.cpu')}
            csLabel={t('stage.cs')}
            idleLabel={t('stage.idle')}
          />
          <svg
            role="img"
            aria-label={t('stage.timeline')}
            width={width}
            height={trackH}
            viewBox={`0 0 ${width} ${trackH}`}
            className="mt-1 block font-mono"
          >
            {state.tasks.map((tk, rowIdx) => {
              const y = 12 + rowIdx * ROW_H;
              const releaseTimes: number[] = [];
              for (let tm = 0; tm <= state.horizon; tm += tk.period) releaseTimes.push(tm);
              const taskMisses = state.misses.filter((m) => m.task === tk.index);
              return (
                <g key={tk.id}>
                  <line
                    x1={8}
                    x2={8 + state.horizon * UNIT}
                    y1={y + 8}
                    y2={y + 8}
                    stroke="rgb(var(--border))"
                  />
                  {releaseTimes.map((tm) => {
                    const x = 8 + tm * UNIT;
                    return (
                      <g key={tm}>
                        <line
                          x1={x}
                          x2={x}
                          y1={y}
                          y2={y + 14}
                          stroke={procFill(tk.index)}
                          strokeWidth={2}
                        />
                        {tm > 0 && (
                          <polygon
                            points={`${x - 3},${y + 13} ${x + 3},${y + 13} ${x},${y + 18}`}
                            fill={procFill(tk.index)}
                          />
                        )}
                      </g>
                    );
                  })}
                  {taskMisses.map((m, mi) => {
                    const mx = 8 + m.time * UNIT;
                    return (
                      <g key={mi}>
                        <circle cx={mx} cy={y + 8} r={7} fill="rgb(var(--err))" />
                        <text
                          x={mx}
                          y={y + 11.5}
                          textAnchor="middle"
                          fontSize={10}
                          fontWeight={700}
                          fill={procInk(0)}
                        >
                          !
                        </text>
                        <title>{`${tk.id} ${t('stage.miss')} @ t=${m.time}`}</title>
                      </g>
                    );
                  })}
                </g>
              );
            })}
            {!state.done && state.time < state.horizon && (
              <line
                x1={8 + state.time * UNIT}
                x2={8 + state.time * UNIT}
                y1={0}
                y2={trackH}
                stroke="rgb(var(--text))"
                strokeDasharray="3 2"
                strokeWidth={1.5}
              />
            )}
          </svg>
        </ScrollArea>
      </div>
    </div>
  );
}
