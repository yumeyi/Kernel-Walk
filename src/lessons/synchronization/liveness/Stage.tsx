import { useRef } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { Metric, MetricGrid } from '@/components/Metric';
import {
  TASKS,
  type LiveMetrics,
  type LiveState,
  type ScenarioId,
  type TickStatus,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const CELL: Record<TickStatus, string> = {
  run: 'bg-accent text-white dark:text-bg',
  ready: 'border border-dashed border-muted/60 bg-surface-2',
  blocked: 'bg-warn/40 text-text',
  done: '',
  future: '',
  absent: '',
};
const GLYPH: Record<TickStatus, string> = {
  run: '▶',
  ready: '',
  blocked: '⏸',
  done: '',
  future: '',
  absent: '',
};

export function Timeline({
  id,
  state,
  total,
  t,
}: {
  id: ScenarioId;
  state: LiveState;
  /** Number of ticks of the whole run (columns). */
  total: number;
  t: T;
}) {
  const defs = TASKS[id];
  const box = useRef<HTMLDivElement>(null);
  const now = state.history.length - 1;
  // Keep the tick just simulated in view on a phone (ARCHITECTURE §8).
  useScrollIntoView(box, '[data-current]', [id, now]);
  return (
    <div>
      <ScrollArea ref={box} label={t('tl.label')}>
        {/* relative: the cells' sr-only text is absolutely positioned and must stay inside the scroller */}
        <div className="relative">
          <table className="border-collapse text-xs" aria-label={t('tl.label')}>
            <thead>
              <tr className="text-muted">
                <th
                  scope="col"
                  className="sticky left-0 z-10 bg-surface pr-2 text-left font-medium"
                >
                  {t('tl.task')}
                </th>
                {Array.from({ length: total }, (_, k) => (
                  <th
                    key={k}
                    scope="col"
                    className="w-7 min-w-7 text-center font-mono font-normal"
                    data-current={k === now || undefined}
                  >
                    {k}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {defs.map((d, i) => (
                <tr key={d.name}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 whitespace-nowrap bg-surface py-0.5 pr-2 text-left font-medium"
                  >
                    <span
                      className="rounded px-1.5 py-0.5 font-mono font-semibold"
                      style={{ background: procFill(i), color: procInk(i) }}
                    >
                      {d.name}
                    </span>{' '}
                    <span className="text-muted">
                      {t('tl.prio')} {state.priority[i]}
                    </span>
                  </th>
                  {Array.from({ length: total }, (_, k) => {
                    const s = k < state.history.length ? state.history[k]![i]! : 'future';
                    return (
                      <td key={k} className="p-0.5">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded text-[10px] ${CELL[s]}`}
                          title={t(`tl.${s}` as StringKey)}
                        >
                          <span aria-hidden="true">{GLYPH[s]}</span>
                          <span className="sr-only">{t(`tl.${s}` as StringKey)}</span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ScrollArea>
      <ul className="m-0 mt-2 flex list-none flex-wrap gap-x-4 gap-y-1 p-0 text-[11px] text-muted">
        {/* starvation has no lock, so nothing is ever blocked on it (L-U10-05) */}
        {(id === 'inversion'
          ? (['run', 'ready', 'blocked'] as const)
          : (['run', 'ready'] as const)
        ).map((s) => (
          <li key={s} className="flex items-center gap-1.5">
            <span
              className={`inline-flex h-4 w-4 items-center justify-center rounded text-[9px] ${CELL[s]}`}
            >
              {GLYPH[s]}
            </span>
            {t(`tl.${s}` as StringKey)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EventList({ state, t }: { state: LiveState; t: T }) {
  return (
    <div>
      <p className="label mb-1">{t('events.title')}</p>
      {state.events.length === 0 ? (
        <span className="text-xs text-muted">{t('events.none')}</span>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-sm">
          {state.events.map((e, i) => (
            <li key={i}>{t(e.key, e.params)}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Results({
  id,
  fix,
  state,
  final,
  m,
  t,
}: {
  id: ScenarioId;
  fix: boolean;
  state: LiveState;
  final: LiveState;
  m: LiveMetrics;
  t: T;
}) {
  const defs = TASKS[id];
  const lockLine =
    id === 'inversion'
      ? state.owner === null
        ? t('tl.free')
        : t('tl.owner', { who: defs[state.owner]!.name })
      : null;
  const done = final.t === state.t;
  return (
    <div className="flex flex-col gap-2">
      {lockLine && <p className="m-0 text-xs text-muted">{lockLine}</p>}
      <p className="m-0 text-xs text-muted">
        {t((fix ? `summary.${id}.fix` : `summary.${id}`) as StringKey)}
      </p>
      {done && (
        <MetricGrid>
          {id === 'inversion' ? (
            <>
              <Metric label={t('m.finish', { task: 'H' })} value={m.finish.H ?? '—'} />
              <Metric label={t('m.blocked')} value={m.blockedTicks} />
              <Metric label={t('m.inversion')} value={m.inversionTicks} />
            </>
          ) : (
            <>
              <Metric label={t('m.finish', { task: 'L' })} value={m.finish.L ?? '—'} />
              <Metric label={t('m.waited', { task: 'L' })} value={m.waited.L ?? 0} />
            </>
          )}
        </MetricGrid>
      )}
    </div>
  );
}
