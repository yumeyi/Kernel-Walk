import { procFill, procInk } from '@/components/procColor';
import { progOpText } from '@/engine/semProgram';
import { useI18n } from '@/i18n/I18nProvider';
import { READERS, scenario, threadStatus, type ScenarioId, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  id,
  state,
  t,
  onStep,
  full,
}: {
  id: ScenarioId;
  state: State;
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const scn = scenario(id);
  const { joinList } = useI18n();
  const names = scn.names;
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('sem.title')}>
        <p className="label m-0 mb-2">{t('sem.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-xs">
          {Object.keys(scn.sems).map((k) => {
            const v = state.sems.values[k]!;
            const q = joinList((state.sems.queues[k] ?? []).map((i) => names[i]!));
            return (
              <li key={k}>
                <span className="font-mono text-muted">{k}</span>{' '}
                <span className={`font-mono text-base font-bold ${v < 0 ? 'text-warn' : ''}`}>
                  {v}
                </span>
                {q && <span className="ml-1 text-warn">{t('sem.sleeping', { who: q })}</span>}
              </li>
            );
          })}
          {Object.entries(state.vars).map(([k, v]) => (
            <li key={k}>
              <span className="font-mono text-muted">{k}</span>{' '}
              <span className="font-mono text-base font-bold">{v}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {names.map((name, th) => (
          <ThreadCard
            key={th}
            id={id}
            state={state}
            thread={th}
            name={name}
            isReader={th < READERS}
            t={t}
            onStep={onStep}
            full={full}
          />
        ))}
      </div>

      {state.violated && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.violation')}
        </p>
      )}
      {state.deadlock && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.deadlock')}
        </p>
      )}
      {/* the unsafe version has no gate, so its writer never waits and nothing can overtake it */}
      {id !== 'unsafe' && (
        <p className="m-0 text-xs text-muted">
          {t('stat.overtakes', { n: state.counters.overtakes ?? 0 })}
        </p>
      )}
    </div>
  );
}

function ThreadCard({
  id,
  state,
  thread,
  name,
  isReader,
  t,
  onStep,
  full,
}: {
  id: ScenarioId;
  state: State;
  thread: number;
  name: string;
  isReader: boolean;
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const ops = scenario(id).threads[thread]!;
  const me = state.threads[thread]!;
  const status = threadStatus(id, state, thread);
  const inside = state.inside[thread];
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-2.5 transition-colors"
      style={{ borderColor: state.last === thread ? procFill(thread) : 'rgb(var(--border))' }}
      aria-label={name}
    >
      <p className="m-0 flex flex-wrap items-center gap-1.5 text-sm font-semibold">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ background: procFill(thread), color: procInk(thread) }}
        >
          {name}
        </span>
        <span className="text-xs font-normal text-muted">
          {isReader ? t('thread.reader') : t('thread.writer')}
        </span>
        {inside && (
          <span
            className={`rounded-full border px-1.5 text-[10px] ${
              inside === 'write'
                ? 'border-err/60 bg-err/10 text-err'
                : 'border-ok/60 bg-ok/10 text-ok'
            }`}
          >
            {inside === 'write' ? t('thread.writing') : t('thread.reading')}
          </span>
        )}
      </p>
      <ol className="m-0 flex list-none flex-col gap-0.5 p-0 font-mono text-[10.5px] leading-4">
        {ops.map((op, i) => {
          const isNext = status !== 'done' && i === me.pc;
          const done = i < me.pc;
          return (
            <li
              key={i}
              aria-current={isNext ? 'step' : undefined}
              className={`flex items-start gap-1 rounded border px-1.5 py-0.5 ${
                isNext
                  ? status === 'blocked'
                    ? 'border-warn bg-warn/10 font-semibold'
                    : 'border-accent bg-accent/10 font-semibold'
                  : done
                    ? 'border-transparent text-muted line-through'
                    : 'border-border'
              }`}
            >
              <span aria-hidden="true" className="w-2.5 shrink-0">
                {isNext ? '▶' : ''}
              </span>
              <span className="min-w-0 break-words">{progOpText(op)}</span>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="btn btn-primary px-2 py-1 text-xs"
        disabled={status !== 'ok' || full}
        onClick={() => onStep(thread)}
      >
        {status === 'done'
          ? t('thread.finished')
          : status === 'blocked'
            ? t('thread.blocked')
            : t('thread.step', { who: name })}
      </button>
    </section>
  );
}
