import { useI18n } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import { LIMITS, opText, PROGRAMS, runnable, type State, type Who } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const NAMES = ['P', 'C'] as const;

export function Stage({
  state,
  t,
  onStep,
  full,
}: {
  state: State;
  t: T;
  onStep: (who: Who) => void;
  full: boolean;
}) {
  const { joinList } = useI18n();
  const sleeping = (sem: string) => joinList((state.sems.queues[sem] ?? []).map((w) => NAMES[w]!));
  return (
    <div className="flex flex-col gap-3">
      <section aria-label={t('buffer.title')}>
        <p className="label mb-1">{t('buffer.title')}</p>
        <ol className="m-0 flex list-none flex-wrap gap-2 p-0">
          {state.slots.map((item, i) => (
            <li key={i} className="flex flex-col items-center gap-0.5">
              <span className="h-4 text-[10px] font-semibold text-accent">
                {state.inIdx === i ? `${t('buffer.in')} ▼` : ''}
              </span>
              <span
                className={`flex h-11 w-14 items-center justify-center rounded-lg border-2 font-mono text-sm font-semibold transition-colors ${
                  item === null ? 'border-dashed border-border text-muted' : 'border-ok bg-ok/15'
                }`}
              >
                {item === null ? '–' : `#${item}`}
              </span>
              <span className="h-4 text-[10px] font-semibold text-warn">
                {state.outIdx === i ? `▲ ${t('buffer.out')}` : ''}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-lg border-2 border-border p-3" aria-label={t('sem.title')}>
        <p className="label m-0 mb-2">{t('sem.title')}</p>
        <ul className="m-0 grid list-none gap-x-6 gap-y-1 p-0 sm:grid-cols-3">
          {(['empty', 'full', 'mutex'] as const)
            .filter(
              (k) => k in state.sems.values && !(state.scenario === 'overflow' && k === 'empty'),
            )
            .map((k) => {
              const v = state.sems.values[k]!;
              return (
                <li key={k} className="text-xs">
                  <span className="text-muted">{t(`sem.${k}` as StringKey)}</span>
                  <br />
                  <span className={`font-mono text-lg font-bold ${v < 0 ? 'text-warn' : ''}`}>
                    {v}
                  </span>
                  {sleeping(k) && (
                    <span className="ml-2 text-warn">
                      {t('sem.sleeping', { who: sleeping(k) })}
                    </span>
                  )}
                </li>
              );
            })}
        </ul>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((who) => (
          <ThreadCard key={who} state={state} who={who} t={t} onStep={onStep} full={full} />
        ))}
      </div>

      {state.deadlock && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.deadlock')}
        </p>
      )}
      {state.lost > 0 && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.overflow', { n: state.lost })}
        </p>
      )}
      {state.underflow && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.underflow')}
        </p>
      )}
      <p className="m-0 text-xs text-muted">
        {t('stat.consumed', {
          list: state.consumed.length
            ? state.consumed.map((i) => `#${i}`).join(' ')
            : t('stat.none'),
        })}
      </p>
    </div>
  );
}

function ThreadCard({
  state,
  who,
  t,
  onStep,
  full,
}: {
  state: State;
  who: Who;
  t: T;
  onStep: (who: Who) => void;
  full: boolean;
}) {
  const prog = PROGRAMS[state.scenario][who];
  const me = state.threads[who];
  const status = runnable(state, who);
  const label = who === 0 ? t('thread.producer') : t('thread.consumer');
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
      style={{ borderColor: state.last === who ? procFill(who) : 'rgb(var(--border))' }}
      aria-label={label}
    >
      <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ background: procFill(who), color: procInk(who) }}
        >
          {NAMES[who]}
        </span>
        <span className="text-sm">{label}</span>
      </p>
      <p className="m-0 text-xs text-muted">
        {t('stat.round', { n: Math.min(me.iter + 1, LIMITS.rounds), max: LIMITS.rounds })}
        {me.item !== null && <> · {t('stat.holding', { item: me.item })}</>}
      </p>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[11px] leading-4">
        {prog.map((op, i) => {
          const isNext = status !== 'done' && i === me.pc;
          return (
            <li
              key={i}
              aria-current={isNext ? 'step' : undefined}
              className={`flex items-start gap-2 rounded border px-2 py-1 ${
                isNext
                  ? status === 'blocked'
                    ? 'border-warn bg-warn/10 font-semibold'
                    : 'border-accent bg-accent/10 font-semibold'
                  : 'border-border'
              }`}
            >
              <span aria-hidden="true" className="w-3 shrink-0">
                {isNext ? '▶' : ''}
              </span>
              <span className="min-w-0 break-words">{opText(op)}</span>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="btn btn-primary"
        disabled={status !== 'ok' || full}
        onClick={() => onStep(who)}
      >
        {status === 'done'
          ? t('thread.finished')
          : status === 'blocked'
            ? t('thread.blocked')
            : t('thread.step', { who: NAMES[who] })}
      </button>
    </section>
  );
}
