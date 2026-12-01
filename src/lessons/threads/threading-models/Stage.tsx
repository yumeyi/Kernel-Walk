import { useRef } from 'react';
import { ScrollArea } from '@/components/ScrollArea';
import { useScrollIntoView } from '@/components/scrollLayout';
import type { Trace } from '@/engine/trace';
import type { State, ThreadState } from './engine';
import type { StringKey } from './strings';

type T = (k: StringKey, p?: Record<string, string | number>) => string;

const FILL: Record<ThreadState, string> = {
  waiting: 'bg-text/20',
  queued: 'bg-accent/50',
  running: 'bg-ok',
  blocked: 'bg-warn',
  done: 'bg-text/5',
};
const CHIP: Record<ThreadState, string> = {
  waiting: 'border-border',
  queued: 'border-accent',
  running: 'border-ok',
  blocked: 'border-warn',
  done: 'border-border opacity-60',
};
const ORDER: ThreadState[] = ['running', 'queued', 'blocked', 'waiting', 'done'];

export function ModelStage({ state, bursts, t }: { state: State; bursts: number[]; t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <section aria-label={t('row.user')}>
        <p className="label mb-1.5">{t('row.user')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {state.threads.map((th) => (
            <li
              key={th.id}
              className={`min-w-[8.5rem] rounded-lg border-2 bg-surface px-2 py-1 text-xs ${CHIP[th.state]}`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`inline-block h-2.5 w-2.5 rounded-sm ${FILL[th.state]}`} />
                <span className="font-mono font-semibold">T{th.id}</span>
                <span className="text-muted">{t(`state.${th.state}` as StringKey)}</span>
              </div>
              <div className="text-muted">
                {th.state === 'done'
                  ? ''
                  : t('chip.burst', {
                      n: th.burst + 1,
                      m: bursts[th.id] ?? 1,
                      left: th.left,
                    })}
                {th.klt !== null && ` · ${t('chip.on', { k: `K${th.klt}` })}`}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label={t('row.kernel')}>
        <p className="label mb-1.5">{t('row.kernel')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {state.klts.map((k) => {
            const owner = k.thread === null ? null : state.threads[k.thread]!;
            return (
              <li
                key={k.id}
                className={`min-w-[6rem] rounded-lg border-2 bg-surface-2 px-2 py-1 text-xs ${owner ? CHIP[owner.state] : 'border-border'}`}
              >
                <span className="font-mono font-semibold">K{k.id}</span>{' '}
                <span className="text-muted">
                  {owner
                    ? `→ T${owner.id} · ${t(`state.${owner.state}` as StringKey)}`
                    : t('row.free')}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <section aria-label={t('row.cores')}>
        <p className="label mb-1.5">{t('row.cores')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {state.cores.map((c, i) => (
            <li
              key={i}
              className={`min-w-[6rem] rounded-lg border-2 px-2 py-1 text-xs ${c === null ? 'border-dashed border-border text-muted' : 'border-ok bg-ok/10'}`}
            >
              <span className="font-mono font-semibold">CPU{i}</span>{' '}
              {c === null ? t('row.idle') : <span className="font-mono">T{c}</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Per-thread color strip: one cell per tick up to the current step (reads the trace, computes nothing). */
export function StateTimeline({
  trace,
  index,
  t,
}: {
  trace: Trace<State, StringKey>;
  index: number;
  t: T;
}) {
  const shown = trace.filter(
    (s, i) => i <= index && i > 0 && s.state.time > trace[i - 1]!.state.time,
  );
  const last = trace[Math.min(index, trace.length - 1)]!.state;
  const box = useRef<HTMLDivElement>(null);
  // the newest tick is the last cell; keep it in view when the strip scrolls
  useScrollIntoView(box, '[data-current]', [index]);
  return (
    <figure className="m-0">
      <figcaption className="label mb-1.5">{t('timeline.title')}</figcaption>
      <div className="flex flex-col gap-1 rounded-lg border border-border bg-surface-2 p-2">
        {/* thread names stay put; only the cells scroll */}
        <div className="flex gap-2 text-xs">
          <div className="flex shrink-0 flex-col gap-1">
            {last.threads.map((th) => (
              <span key={th.id} className="flex h-4 w-6 items-center font-mono">
                T{th.id}
              </span>
            ))}
          </div>
          <ScrollArea ref={box} label={t('timeline.label')} className="min-w-0 flex-1">
            <div className="flex w-max flex-col gap-1" role="img" aria-label={t('timeline.label')}>
              {last.threads.map((th) => (
                <div key={th.id} className="flex h-4 gap-px">
                  {shown.map((s, i) => {
                    const st = s.state.tickStates[th.id] ?? s.state.threads[th.id]!.state;
                    return (
                      <span
                        key={i}
                        title={t(`state.${st}` as StringKey)}
                        data-current={(th.id === 0 && i === shown.length - 1) || undefined}
                        className={`inline-block h-4 w-2.5 ${FILL[st]}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </ScrollArea>
        </div>
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {ORDER.map((s) => (
            <span key={s}>
              <span className={`mr-1 inline-block h-2 w-2 rounded-sm ${FILL[s]}`} />
              {t(`state.${s}` as StringKey)}
            </span>
          ))}
        </p>
      </div>
    </figure>
  );
}
