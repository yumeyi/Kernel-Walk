import { procFill, procInk } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import {
  DELTA,
  EXPECTED,
  instrText,
  PROGRAMS,
  runnable,
  type State,
  type ThreadId,
} from './engine';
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
  onStep: (thread: ThreadId) => void;
  /** The action log is full. */
  full: boolean;
}) {
  const { withColon } = useI18n();
  const mutex = state.mode === 'mutex';
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr]">
        <ThreadCard state={state} thread={0} t={t} onStep={onStep} full={full} />
        <section
          className="flex min-w-[10rem] flex-col items-center justify-center gap-2 rounded-lg border-2 border-border p-3"
          aria-label={t('shared.title')}
        >
          <p className="label m-0">{t('shared.title')}</p>
          <p className="m-0 font-mono text-sm text-muted">{t('shared.counter')}</p>
          <p
            className={`m-0 font-mono text-4xl font-bold transition-colors ${
              state.correct === false ? 'text-err' : state.correct === true ? 'text-ok' : ''
            }`}
          >
            {state.counter}
          </p>
          <p className="m-0 text-xs text-muted">
            <span className="font-mono">{t('shared.mutex')}</span>
            {withColon('')}
            {!mutex
              ? t('shared.hidden')
              : state.holder === null
                ? t('shared.free')
                : t('shared.heldBy', { n: state.holder + 1 })}
          </p>
        </section>
        <ThreadCard state={state} thread={1} t={t} onStep={onStep} full={full} />
      </div>

      {state.correct !== null && (
        <p
          className={`m-0 rounded-lg border px-3 py-2 text-sm font-semibold ${
            state.correct ? 'border-ok/50 bg-ok/10 text-ok' : 'border-err/50 bg-err/10 text-err'
          }`}
        >
          {state.correct
            ? t('result.ok', { v: state.counter })
            : t('result.bad', { v: state.counter, e: EXPECTED })}
        </p>
      )}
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
  thread: ThreadId;
  t: T;
  onStep: (thread: ThreadId) => void;
  full: boolean;
}) {
  const { withColon } = useI18n();
  const prog = PROGRAMS[state.mode];
  const me = state.threads[thread];
  const status = runnable(state, thread);
  return (
    <section
      className="flex flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
      style={{ borderColor: state.last === thread ? procFill(thread) : 'rgb(var(--border))' }}
      aria-label={t('thread.title', {
        n: thread + 1,
        stmt: DELTA[thread] === 1 ? 'counter++' : 'counter--',
      })}
    >
      <p className="m-0 flex items-center gap-2 font-semibold">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ background: procFill(thread), color: procInk(thread) }}
        >
          T{thread + 1}
        </span>
        <span className="font-mono text-sm">{DELTA[thread] === 1 ? 'counter++' : 'counter--'}</span>
      </p>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-xs">
        {prog.map((o, i) => {
          const isNext = i === me.pc;
          const done = i < me.pc;
          return (
            <li
              key={i}
              aria-current={isNext ? 'step' : undefined}
              className={`flex items-center gap-2 rounded border px-2 py-1 ${
                isNext
                  ? 'border-accent bg-accent/10 font-semibold'
                  : done
                    ? 'border-transparent text-muted line-through'
                    : 'border-border'
              }`}
            >
              <span aria-hidden="true" className="w-3">
                {isNext ? '▶' : done ? '✓' : ''}
              </span>
              {instrText(thread, o)}
            </li>
          );
        })}
      </ol>
      <p className="m-0 text-xs text-muted">
        {withColon(t('thread.reg', { n: thread + 1 }))}
        <span className="font-mono text-sm text-text">{me.reg ?? t('thread.none')}</span>
      </p>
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
