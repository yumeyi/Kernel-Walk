import { procFill, procInk } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import {
  cardText,
  conditions,
  scenario,
  threadStatus,
  type Action,
  type ScenarioId,
  type State,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const ROWS = [
  ['mutualExclusion', 'cond.mutex', 'cond.mutexHelp'],
  ['holdAndWait', 'cond.hold', 'cond.holdHelp'],
  ['noPreemption', 'cond.nopre', 'cond.nopreHelp'],
  ['circularWait', 'cond.circular', 'cond.circularHelp'],
] as const;

export function Stage({
  id,
  state,
  history,
  t,
  onStep,
  full,
}: {
  id: ScenarioId;
  state: State;
  history: readonly Action[];
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const { withColon, joinList } = useI18n();
  const scn = scenario(id);
  const names = scn.names;
  const cond = conditions(state);
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <section className="rounded-lg border-2 border-border p-3" aria-label={t('lock.title')}>
          <p className="label m-0 mb-2">{t('lock.title')}</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
            {Object.keys(scn.sems).map((k) => {
              const h = state.holders[k] ?? [];
              const q = state.sems.queues[k] ?? [];
              return (
                <li key={k} className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold">{k}</span>
                  <span className={h.length ? 'font-semibold' : 'text-muted'}>
                    {h.length ? t('lock.heldBy', { who: names[h[0]!]! }) : t('lock.free')}
                  </span>
                  {q.length > 0 && (
                    <span className="text-xs text-warn">
                      {t('lock.waiting', { who: joinList(q.map((i) => names[i]!)) })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="m-0 mt-2 text-xs text-muted">
            {withColon(t('cond.waitFor'))}
            {cond.waitFor.every((w) => w.length === 0)
              ? t('cond.none')
              : joinList(
                  cond.waitFor.flatMap((tos, from) =>
                    tos.map((to) => t('cond.edge', { from: names[from]!, to: names[to]! })),
                  ),
                )}
          </p>
        </section>
        <section className="rounded-lg border-2 border-border p-3" aria-label={t('cond.title')}>
          <p className="label m-0 mb-2">{t('cond.title')}</p>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
            {ROWS.map(([key, name, help]) => {
              const on = cond[key];
              return (
                <li key={key} className="flex items-start gap-2">
                  <span
                    className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      on ? 'bg-err/20 text-err' : 'bg-surface-2 text-muted'
                    }`}
                    aria-hidden="true"
                  >
                    {on ? '✓' : '–'}
                  </span>
                  <span>
                    <span className="font-semibold">{t(name)}</span>{' '}
                    <span className="sr-only">{on ? t('cond.holds') : t('cond.not')}</span>
                    <span className="block text-xs text-muted">{t(help)}</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {names.map((name, th) => {
          const ops = scn.threads[th]!;
          const me = state.threads[th]!;
          const status = threadStatus(id, state, th);
          return (
            <section
              key={th}
              className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
              style={{ borderColor: state.last === th ? procFill(th) : 'rgb(var(--border))' }}
              aria-label={name}
            >
              <p className="m-0 flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-xs"
                  style={{ background: procFill(th), color: procInk(th) }}
                >
                  {name}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                    status === 'blocked'
                      ? 'border-warn/60 bg-warn/15 text-warn'
                      : 'border-border text-muted'
                  }`}
                >
                  {t(`thread.state.${status === 'ok' ? 'run' : status}` as StringKey)}
                </span>
              </p>
              <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[11px] leading-4">
                {ops.map((_, i) => {
                  const isNext = status !== 'done' && i === me.pc;
                  return (
                    <li
                      key={i}
                      aria-current={isNext ? 'step' : undefined}
                      className={`flex items-start gap-1.5 rounded border px-1.5 py-0.5 ${
                        isNext
                          ? status === 'blocked'
                            ? 'border-warn bg-warn/10 font-semibold'
                            : 'border-accent bg-accent/10 font-semibold'
                          : 'border-border'
                      }`}
                    >
                      <span aria-hidden="true" className="w-2.5 shrink-0">
                        {isNext ? '▶' : ''}
                      </span>
                      <span className="min-w-0 break-words">{cardText(ops, i)}</span>
                    </li>
                  );
                })}
              </ol>
              <button
                type="button"
                className="btn btn-primary px-2 py-1 text-xs"
                disabled={status !== 'ok' || full}
                onClick={() => onStep(th)}
              >
                {status === 'done'
                  ? t('thread.finished')
                  : status === 'blocked'
                    ? t('thread.blocked')
                    : t('thread.step', { who: name })}
              </button>
            </section>
          );
        })}
      </div>

      {state.deadlock && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.deadlock')}
        </p>
      )}
      {history.length > 0 && (
        <ol className="m-0 flex list-none flex-wrap gap-1 p-0" aria-label={t('sched.title')}>
          {history.map((a, i) => (
            <li
              key={i}
              className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold"
              style={{ background: procFill(a.thread), color: procInk(a.thread) }}
            >
              {names[a.thread]}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
