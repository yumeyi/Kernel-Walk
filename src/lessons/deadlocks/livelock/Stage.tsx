import { useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import { procFill, procInk } from '@/components/procColor';
import { Metric, MetricGrid } from '@/components/Metric';
import { LIMITS, type LiveState, type Phase } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const STYLE: Record<Phase, string> = {
  start: 'bg-accent/25',
  try: 'bg-warn/40',
  release: 'bg-err/30',
  backoff: 'border border-dashed border-muted/60 bg-surface-2',
  work: 'bg-ok/40',
  drop: 'bg-ok/25',
  done: '',
};
const GLYPH: Record<Phase, string> = {
  start: '1',
  try: '2',
  release: '↩',
  backoff: '…',
  work: '✓',
  drop: '⤓',
  done: '',
};
const PHASES: Phase[] = ['start', 'try', 'release', 'backoff', 'work', 'drop'];

export function Timeline({ state, total, t }: { state: LiveState; total: number; t: T }) {
  const columns = Math.max(total, 8);
  const box = useRef<HTMLDivElement>(null);
  const now = state.history.length - 1;
  // Keep the tick just simulated in view on a phone (ARCHITECTURE §8).
  useScrollIntoView(box, '[data-current]', [now]);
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
                  {t('tl.thread')}
                </th>
                {Array.from({ length: columns }, (_, k) => (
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
              {([0, 1] as const).map((th) => (
                <tr key={th}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-surface py-0.5 pr-2 text-left font-medium"
                  >
                    <span
                      className="rounded px-1.5 py-0.5 font-mono font-semibold"
                      style={{ background: procFill(th), color: procInk(th) }}
                    >
                      T{th + 1}
                    </span>
                  </th>
                  {Array.from({ length: columns }, (_, k) => {
                    const p = k < state.history.length ? state.history[k]![th] : null;
                    return (
                      <td key={k} className="p-0.5">
                        <div
                          className={`flex h-6 w-6 items-center justify-center rounded text-[11px] font-semibold ${p ? STYLE[p] : ''}`}
                          title={p ? t(`phase.${p}` as StringKey) : undefined}
                        >
                          {p && (
                            <>
                              <span aria-hidden="true">{GLYPH[p]}</span>
                              <span className="sr-only">{t(`phase.${p}` as StringKey)}</span>
                            </>
                          )}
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
        {PHASES.map((p) => (
          <li key={p} className="flex items-center gap-1.5">
            <span
              className={`inline-flex h-4 w-4 items-center justify-center rounded text-[10px] ${STYLE[p]}`}
            >
              {GLYPH[p]}
            </span>
            {t(`phase.${p}` as StringKey)}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Locks({ state, t }: { state: LiveState; t: T }) {
  return (
    <ul
      className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0 text-sm"
      aria-label={t('locks.title')}
    >
      {(['a', 'b'] as const).map((name, i) => (
        <li key={name} className="flex items-center gap-2">
          <span className="font-mono font-bold">{name}</span>
          <span className={state.owner[i] === null ? 'text-muted' : 'font-semibold'}>
            {state.owner[i] === null
              ? t('locks.free')
              : t('locks.heldBy', { n: state.owner[i]! + 1 })}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Results({ state, failures, t }: { state: LiveState; failures: number; t: T }) {
  const done = state.threads.every((th) => th.phase === 'done');
  return (
    <div className="flex flex-col gap-2">
      <MetricGrid>
        <Metric label={t('m.failures')} value={failures} />
        <Metric label={t('m.ticks')} value={`${state.tick} / ${LIMITS.maxTicks}`} />
        {state.finished[0] !== null && <Metric label={t('m.t1')} value={state.finished[0]} />}
        {state.finished[1] !== null && <Metric label={t('m.t2')} value={state.finished[1]} />}
      </MetricGrid>
      {state.repeating && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.livelock')}
        </p>
      )}
      {state.truncated && (
        <p className="m-0 rounded-lg border border-warn/60 bg-warn/10 px-3 py-2 text-sm font-semibold text-warn">
          {/* once one thread is through, nothing collides any more: say which one is left */}
          {state.finished[0] !== null || state.finished[1] !== null
            ? t('banner.truncatedOne', {
                n: LIMITS.maxTicks,
                done: state.finished[0] !== null ? 'T1' : 'T2',
                left: state.finished[0] !== null ? 'T2' : 'T1',
              })
            : t('banner.truncated', { n: LIMITS.maxTicks })}
        </p>
      )}
      {done && (
        <p className="m-0 rounded-lg border border-ok/50 bg-ok/10 px-3 py-2 text-sm font-semibold text-ok">
          {t('banner.done')}
        </p>
      )}
    </div>
  );
}
