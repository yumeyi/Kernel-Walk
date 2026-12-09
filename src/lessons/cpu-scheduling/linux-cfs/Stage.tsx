import { useRef } from 'react';
import { GanttChart } from '@/components/GanttChart';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { procFill } from '@/components/procColor';
import type { CfsState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  state,
  onSeek,
  t,
}: {
  state: CfsState;
  onSeek: (time: number) => void;
  t: T;
}) {
  const name = (i: number) => state.tasks[i]?.id ?? '?';
  const maxVr = Math.max(state.virtualClock, ...state.tasks.map((tk) => tk.vruntime), 1);
  const box = useRef<HTMLDivElement>(null);
  // the chart scrolls on a phone: keep the current millisecond in view while stepping
  useScrollIntoView(box, '[data-current]', [state.time]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="label mb-1">{t('stage.gantt')}</p>
        <ScrollArea ref={box} label={t('stage.gantt')} className="pb-1">
          <GanttChart
            segments={state.segments}
            total={state.totalTicks}
            current={state.done ? undefined : state.time}
            onSeek={onSeek}
            labelOf={name}
            title={t('stage.gantt')}
            csLabel={t('stage.cs')}
            idleLabel={t('stage.idle')}
          />
        </ScrollArea>
      </div>

      {/* Virtual runtime progress track */}
      <div className="rounded-lg border border-border bg-surface-2 p-2.5 text-xs">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="label">
            {state.kept && state.running !== null
              ? t('stage.rbTitleKept', { task: state.tasks[state.running]!.id })
              : t('stage.rbTitle')}
          </span>
          {/* only the identifier and the value are monospace (CJK stays out of font-mono) */}
          <span className="shrink-0 whitespace-nowrap text-accent">
            {state.mode === 'cfs' ? (
              <span className="whitespace-nowrap font-mono">
                {t('stage.vclkCfs', { v: state.virtualClock.toFixed(2) })}
              </span>
            ) : (
              <>
                {t('stage.vclkEevdf')}{' '}
                <span className="whitespace-nowrap font-mono">
                  = {state.virtualClock.toFixed(2)}
                </span>
              </>
            )}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {state.rbOrder.map((idx) => {
            const tk = state.tasks[idx]!;
            const isPicked = state.running === idx;
            return (
              <div
                key={tk.id}
                className={`rounded-md border px-2.5 py-2 ${
                  isPicked
                    ? 'border-accent bg-accent/10'
                    : state.mode === 'eevdf' && !tk.eligible
                      ? 'border-border bg-surface opacity-70'
                      : 'border-border bg-surface'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono font-semibold">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ background: procFill(tk.index) }}
                    />
                    {tk.id}
                    <span className="font-normal text-muted">
                      (nice {tk.nice > 0 ? `+${tk.nice}` : tk.nice})
                    </span>
                  </span>
                  {isPicked && (
                    <span className="shrink-0 whitespace-nowrap rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white dark:text-bg">
                      {t(state.kept ? 'stage.keptTag' : 'stage.nextTag')}
                    </span>
                  )}
                </div>
                <div className="relative mt-1.5 h-2 overflow-hidden rounded bg-surface-2">
                  <div
                    className="h-full rounded transition-[width] duration-200"
                    style={{
                      width: `${Math.min(100, (tk.vruntime / maxVr) * 100)}%`,
                      background: procFill(tk.index),
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 w-0.5 bg-text"
                    style={{ left: `${Math.min(100, (state.virtualClock / maxVr) * 100)}%` }}
                  />
                </div>
                <p className="m-0 mt-1 font-mono text-[11px] tabular-nums text-muted">
                  vr={tk.vruntime.toFixed(2)} · w={tk.weight}
                </p>
                {state.mode === 'eevdf' && (
                  <p className="m-0 mt-0.5 flex items-center justify-between font-mono text-[11px] text-muted">
                    <span>vd={tk.vd.toFixed(2)}</span>
                    <span className={`font-sans ${tk.eligible ? 'text-ok' : 'text-warn'}`}>
                      {tk.eligible ? t('stage.eligible') : t('stage.ineligible')}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
          {state.tasks
            .filter((tk) => !tk.runnable)
            .map((tk) => (
              <div
                key={tk.id}
                className="rounded-md border border-dashed border-border bg-surface px-2.5 py-2 opacity-60"
              >
                <span className="font-mono font-semibold">{tk.id}</span>
                <p className="m-0 mt-1 text-[11px] text-muted">
                  {t('stage.waiting', { t: tk.arrival })}
                </p>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
