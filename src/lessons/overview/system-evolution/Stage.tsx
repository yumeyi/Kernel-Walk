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
/** The CPU row's idle cell. */
const IDLE = { background: 'rgb(var(--muted) / 0.25)' };
const SWATCH = 'inline-block h-3 w-3 rounded-sm';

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
                        ? IDLE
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
      {/* each swatch is drawn exactly like the cell it stands for (Fix16 L-U01-02) */}
      <p className="m-0 flex flex-wrap items-center gap-x-4 text-muted">
        <span className="inline-flex items-center gap-1">
          <span className="inline-flex gap-px" aria-hidden="true">
            {input.jobs.map((job, j) => (
              <span
                key={job.name}
                data-swatch="run"
                className={SWATCH}
                style={{ background: procFill(j) }}
              />
            ))}
          </span>
          {t('legend.run')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" data-swatch="ready" className={`${SWATCH} ${CELL.ready}`} />
          {t('legend.ready')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" data-swatch="io" className={`${SWATCH} ${CELL.io}`} />
          {t('legend.io')}
        </span>
        <span className="inline-flex items-center gap-1">
          <span aria-hidden="true" data-swatch="idle" className={SWATCH} style={IDLE} />
          {t('legend.idle')}
        </span>
      </p>
    </div>
  );
}
