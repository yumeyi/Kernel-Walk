import { procFill, procInk } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import { opText, program, runnable, threadCount, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  state,
  t,
  onStep,
  full,
}: {
  state: State;
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const { withColon } = useI18n();
  const n = threadCount(state.scenario);
  const showCs = state.scenario === 'mutex' || state.scenario === 'pool';
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('sem.title')}>
        <p className="label m-0 mb-2">{t('sem.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-x-8 gap-y-2 p-0">
          {Object.keys(state.sems).map((name) => {
            const v = state.sems[name]!;
            const q = state.queues[name] ?? [];
            return (
              <li key={name} className="flex items-center gap-3">
                <span className="font-mono text-sm font-semibold">{name}</span>
                <span className="text-xs text-muted">{t('sem.value')}</span>
                <span
                  className={`min-w-8 rounded border px-2 py-0.5 text-center font-mono text-lg font-bold ${
                    v < 0 ? 'border-warn/60 bg-warn/15 text-warn' : 'border-border'
                  }`}
                >
                  {v}
                </span>
                <span className="text-xs text-muted">{withColon(t('sem.queue'))}</span>
                {q.length === 0 ? (
                  <span className="text-xs text-muted">{t('sem.noQueue')}</span>
                ) : (
                  <ol className="m-0 flex list-none gap-1 p-0">
                    {q.map((th, i) => (
                      <li
                        key={i}
                        className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold"
                        style={{ background: procFill(th), color: procInk(th) }}
                      >
                        T{th + 1}
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <div className={`grid gap-3 ${n === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
        {Array.from({ length: n }, (_, th) => (
          <ThreadCard key={th} state={state} thread={th} t={t} onStep={onStep} full={full} />
        ))}
      </div>

      {state.deadlock && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.deadlock')}
        </p>
      )}
      {state.violated && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.violation')}
        </p>
      )}
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted">
        {showCs && <span>{t('stat.inCs', { n: state.inCs })}</span>}
        {state.impl === 'spin' && <span>{t('stat.spins', { n: state.spins })}</span>}
        {state.scenario === 'order' && (
          <span>
            {t('stat.order', {
              list: state.done.length ? state.done.join(' → ') : t('stat.none'),
            })}
          </span>
        )}
      </div>
    </div>
  );
}

function ThreadCard({
  state,
  thread,
  t,
  onStep,
  full,
}: {
  state: State;
  thread: number;
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const prog = program(state.scenario, thread);
  const me = state.threads[thread]!;
  const status = runnable(state, thread);
  const spinning =
    state.impl === 'spin' &&
    status === 'ok' &&
    prog[me.pc]?.kind === 'wait' &&
    (state.sems[(prog[me.pc] as { sem: string }).sem] ?? 0) <= 0;
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
      style={{ borderColor: state.last === thread ? procFill(thread) : 'rgb(var(--border))' }}
      aria-label={t('thread.title', { n: thread + 1 })}
    >
      <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ background: procFill(thread), color: procInk(thread) }}
        >
          T{thread + 1}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            status === 'blocked'
              ? 'border-warn/60 bg-warn/15 text-warn'
              : 'border-border text-muted'
          }`}
        >
          {t(`thread.state.${status === 'ok' ? 'ready' : status}` as StringKey)}
        </span>
        {spinning && (
          <span className="text-[11px] font-medium text-err">
            <span aria-hidden="true">⟳</span>
            <span className="sr-only">{t('impl.spin')}</span>
          </span>
        )}
      </p>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-xs">
        {prog.map((op, i) => {
          const isNext = i === me.pc;
          const done = i < me.pc;
          return (
            <li
              key={i}
              aria-current={isNext ? 'step' : undefined}
              className={`flex items-center gap-2 rounded border px-2 py-1 ${
                isNext
                  ? status === 'blocked'
                    ? 'border-warn bg-warn/10 font-semibold'
                    : 'border-accent bg-accent/10 font-semibold'
                  : done
                    ? 'border-transparent text-muted line-through'
                    : 'border-border'
              }`}
            >
              <span aria-hidden="true" className="w-3 shrink-0">
                {isNext ? '▶' : done ? '✓' : ''}
              </span>
              {opText(op)}
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="btn btn-primary"
        disabled={status !== 'ok' || full}
        onClick={() => onStep(thread)}
      >
        {status === 'done'
          ? t('thread.finished')
          : status === 'blocked'
            ? t('thread.blocked')
            : t('thread.step', { n: thread + 1 })}
      </button>
    </section>
  );
}
