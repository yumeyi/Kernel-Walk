import { useRef, type ReactNode } from 'react';
import { GanttChart } from '@/components/GanttChart';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { usePunctuation } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import type { MpState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Chip({ index, label }: { index: number; label: string }) {
  return (
    <span
      className="inline-flex h-6 min-w-[2rem] items-center justify-center rounded px-1.5 font-mono text-xs font-semibold"
      style={{ background: procFill(index), color: procInk(index) }}
    >
      {label}
    </span>
  );
}

/** One core's Gantt chart: scrolls on a phone and keeps the current time unit in view. */
function CoreGantt({
  label,
  time,
  children,
}: {
  label: string;
  time: number;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  useScrollIntoView(box, '[data-current]', [time]);
  return (
    <ScrollArea ref={box} label={label} className="pb-1">
      {children}
    </ScrollArea>
  );
}

export function Stage({
  state,
  total,
  onSeek,
  t,
}: {
  state: MpState;
  total: number;
  onSeek: (time: number) => void;
  t: T;
}) {
  const name = (i: number) => state.procs[i]?.id ?? '?';
  const { withColon } = usePunctuation();
  const cpuTitle = (c: 0 | 1) => {
    if (state.mode === 'hmp') return c === 0 ? t('stage.cpu0Big') : t('stage.cpu1Little');
    if (state.mode === 'numa') return c === 0 ? t('stage.cpu0Node') : t('stage.cpu1Node');
    return c === 0 ? t('stage.cpu0') : t('stage.cpu1');
  };

  return (
    <div className="flex flex-col gap-4">
      {state.mode === 'common' && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-2 px-3 py-2">
          <span className="text-xs font-semibold text-muted">{t('stage.sharedQ')}</span>
          {state.sharedQueue.length === 0 ? (
            <span className="text-xs text-muted">{t('stage.empty')}</span>
          ) : (
            state.sharedQueue.map((i) => <Chip key={i} index={i} label={name(i)} />)
          )}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((c) => {
          const runIdx = state.coreRunning[c];
          const runProc = runIdx !== null ? state.procs[runIdx] : null;
          const isRemote =
            state.mode === 'numa' &&
            runProc !== null &&
            runProc !== undefined &&
            runProc.homeNode !== c;
          return (
            <div
              key={c}
              className="flex min-w-0 flex-col gap-2 rounded-lg border border-border p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="label">{cpuTitle(c)}</span>
                <span className="font-mono text-xs text-muted">
                  {t('stage.time', { t: state.time })}
                </span>
              </div>
              <div className="flex min-h-[2rem] items-center gap-2">
                {runProc ? (
                  <>
                    <Chip index={runProc.index} label={`${runProc.id} (${runProc.remaining})`} />
                    {runProc.migrations > 0 && (
                      <span className="text-[11px] text-warn">
                        {t('stage.migrated', { n: runProc.migrations })}
                      </span>
                    )}
                    {isRemote && (
                      <span className="rounded bg-err/15 px-1.5 py-0.5 text-[11px] font-medium text-err">
                        {t('stage.remoteBadge')}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-xs text-muted">{t('stage.idle')}</span>
                )}
              </div>
              {state.mode !== 'common' && (
                <div className="flex flex-wrap items-center gap-1.5 rounded bg-surface-2 px-2 py-1">
                  <span className="text-[11px] text-muted">{withColon(t('stage.localQ'))}</span>
                  {state.coreQueues[c].length === 0 ? (
                    <span className="text-[11px] text-muted">{t('stage.empty')}</span>
                  ) : (
                    state.coreQueues[c].map((i) => <Chip key={i} index={i} label={name(i)} />)
                  )}
                </div>
              )}
              <CoreGantt label={cpuTitle(c)} time={state.time}>
                <GanttChart
                  segments={state.coreSegments[c]}
                  total={total}
                  current={state.done ? undefined : state.time}
                  onSeek={onSeek}
                  labelOf={name}
                  title={cpuTitle(c)}
                  csLabel={t('stage.cs')}
                  idleLabel={t('stage.idle')}
                />
              </CoreGantt>
            </div>
          );
        })}
      </div>
    </div>
  );
}
