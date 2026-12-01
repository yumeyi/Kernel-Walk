import { useRef } from 'react';
import { procFill, procInk } from '@/components/procColor';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import type { State, Task } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const UNIT = 22;

export function WorkerCards({
  state,
  tasks,
  perRequest,
  t,
}: {
  state: State;
  tasks: Task[];
  /** Thread-per-request: W{i} belongs to request i and is never idle, only not-yet or gone. */
  perRequest: boolean;
  t: T;
}) {
  return (
    <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={t('workers.title')}>
      {state.workers.map((id, w) => {
        const task = id === null ? null : tasks[id]!;
        return (
          <li
            key={w}
            className={`min-w-[7rem] rounded-lg border-2 bg-surface px-2 py-1 text-xs ${task ? 'border-ok' : 'border-dashed border-border text-muted'}`}
          >
            <span className="font-mono font-semibold">{t('worker.label', { i: w })}</span>{' '}
            {task ? (
              <span className="font-mono">
                {task.label} <span className="text-muted">({state.tasks[id!]!.left})</span>
              </span>
            ) : perRequest ? (
              t(state.tasks[w]?.status === 'done' ? 'worker.gone' : 'worker.notYet')
            ) : (
              t('worker.idle')
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function QueueView({ state, tasks, t }: { state: State; tasks: Task[]; t: T }) {
  return (
    <section aria-label={t('queue.title')}>
      <p className="label mb-1.5">{t('queue.title')}</p>
      {state.queue.length === 0 ? (
        <p className="m-0 text-xs text-muted">{t('queue.empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
          {state.queue.map((id) => (
            <li
              key={id}
              className="rounded border border-accent bg-accent/10 px-1.5 py-0.5 font-mono text-xs"
            >
              {tasks[id]!.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** One row per worker; blocks are placed from the task views of the current state (no logic, just layout). */
export function LaneTimeline({ state, tasks, t }: { state: State; tasks: Task[]; t: T }) {
  const box = useRef<HTMLDivElement>(null);
  // keep the newest blocks (those reaching the current time) in view on a phone
  useScrollIntoView(box, '[data-current]', [state.time]);
  const rows = state.workers.map((_, w) => {
    const segs = tasks
      .filter((task) => state.tasks[task.id]!.worker === w && state.tasks[task.id]!.start !== null)
      .map((task) => {
        const v = state.tasks[task.id]!;
        const end = v.finish ?? state.time;
        return { task, start: v.start!, end };
      })
      .sort((a, b) => a.start - b.start);
    return segs;
  });
  return (
    <figure className="m-0">
      <figcaption className="label mb-1.5">{t('timeline.title')}</figcaption>
      <ScrollArea
        ref={box}
        label={t('timeline.label')}
        className="rounded-lg border border-border bg-surface-2 p-2"
      >
        <div className="flex w-max flex-col gap-1" role="img" aria-label={t('timeline.label')}>
          {rows.map((segs, w) => {
            let at = 0;
            return (
              <div key={w} className="flex items-center gap-2 text-xs">
                <span className="w-8 shrink-0 font-mono">{t('worker.label', { i: w })}</span>
                <div className="flex h-6">
                  {segs.map(({ task, start, end }) => {
                    const gap = start - at;
                    at = end;
                    const setup = Math.min(task.setup, Math.max(0, end - start));
                    return (
                      <div key={task.id} className="flex">
                        {gap > 0 && <span style={{ width: gap * UNIT }} />}
                        {setup > 0 && (
                          <span
                            title={t('timeline.setup')}
                            className="border border-dashed border-border bg-text/10"
                            style={{ width: setup * UNIT }}
                          />
                        )}
                        {end - start - setup > 0 && (
                          <span
                            data-current={end === state.time || undefined}
                            title={task.label}
                            className="flex items-center justify-center overflow-hidden whitespace-nowrap border border-surface text-[10px] font-semibold"
                            style={{
                              width: (end - start - setup) * UNIT,
                              background: procFill(task.id),
                              color: procInk(task.id),
                            }}
                          >
                            {task.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </ScrollArea>
    </figure>
  );
}
