import { useRef } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import type { Input, State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const CELL: Record<string, string> = {
  ready: 'bg-accent/30',
  io: 'bg-warn/50',
  done: 'bg-transparent',
};

export function Stage({
  state,
  input,
  total,
  t,
}: {
  state: State;
  input: Input;
  total: number;
  t: T;
}) {
  const cols = Math.max(total, state.t);
  const cpuRow = Array.from({ length: cols }, (_, k) => {
    const j = state.timeline.findIndex((row) => row[k] === 'run');
    return j;
  });
  // the timeline is wider than a phone: keep the last simulated tick in view while stepping
  const box = useRef<HTMLDivElement>(null);
  useScrollIntoView(box, '[data-current]', [state.t, cols]);
  // row labels stay put while the cells scroll under them
  const label = 'sticky left-0 z-10 w-14 shrink-0';
  return (
    <div className="flex flex-col gap-2 text-xs">
      <ScrollArea ref={box} label={t('timeline.label')}>
        <div className="flex w-max flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className={`${label} bg-surface font-semibold`}>{t('row.cpu')}</span>
            <div className="flex gap-px" aria-hidden="true">
              {cpuRow.map((j, k) => (
                <span
                  key={k}
                  data-current={k === state.t - 1 || undefined}
                  className={`h-5 w-4 rounded-sm text-center text-[10px] leading-5 ${k < state.t ? '' : 'border border-border'}`}
                  style={
                    k < state.t && j >= 0
                      ? { background: procFill(j), color: procInk(j) }
                      : k < state.t
                        ? { background: 'rgb(var(--muted) / 0.25)' }
                        : undefined
                  }
                >
                  {k < state.t && j >= 0 ? input.jobs[j]!.name : ''}
                </span>
              ))}
            </div>
          </div>
          {input.jobs.map((job, j) => (
            <div key={job.name} className="flex items-center gap-2">
              <span
                className={`${label} rounded px-1.5 py-0.5 text-center font-semibold`}
                style={{ background: procFill(j), color: procInk(j) }}
              >
                {job.name}
              </span>
              <div className="flex gap-px" aria-hidden="true">
                {Array.from({ length: cols }, (_, k) => {
                  const c = k < state.t ? state.timeline[j]![k] : undefined;
                  return (
                    <span
                      key={k}
                      className={`h-5 w-4 rounded-sm ${c ? (c === 'run' ? '' : CELL[c]) : 'border border-border'}`}
                      style={c === 'run' ? { background: procFill(j) } : undefined}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
      <p className="m-0 flex flex-wrap gap-x-4 text-muted">
        <span>
          <span aria-hidden="true">
            {input.jobs.map((job, j) => (
              <span key={job.name} style={{ color: procFill(j) }}>
                ■
              </span>
            ))}
          </span>{' '}
          {t('legend.run')}
        </span>
        <span className="text-accent">■ {t('legend.ready')}</span>
        <span className="text-warn">■ {t('legend.io')}</span>
        <span>
          <span style={{ color: 'rgb(var(--muted) / 0.4)' }}>■</span> {t('legend.idle')}
        </span>
      </p>
    </div>
  );
}
