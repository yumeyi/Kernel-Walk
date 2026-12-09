import { procFill, procInk } from '@/components/procColor';
import { monOpText } from '@/engine/monitorProgram';
import { useI18n } from '@/i18n/I18nProvider';
import { ROUNDS, scenario, threadStatus, type ScenarioId, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const chips = (names: readonly string[], ids: readonly number[]) =>
  ids.length === 0 ? null : (
    <ol className="m-0 flex list-none gap-1 p-0">
      {ids.map((id, i) => (
        <li
          key={i}
          className="rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold"
          style={{ background: procFill(id), color: procInk(id) }}
        >
          {names[id]}
        </li>
      ))}
    </ol>
  );

export function Stage({
  id,
  state,
  ran,
  t,
  onStep,
  full,
}: {
  id: ScenarioId;
  state: State;
  /** Per thread, the lines it has executed this round (`ranThisRound`). */
  ran: readonly ReadonlySet<number>[];
  t: T;
  onStep: (thread: number) => void;
  full: boolean;
}) {
  const { withColon } = useI18n();
  const scn = scenario(id);
  const names = scn.names;
  const owner = state.owners.m;
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('mon.title')}>
        <p className="label m-0 mb-2">{t('mon.title')}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1 text-xs">
            <p className="m-0">
              <span className="text-muted">
                <span className="font-mono">{t('mon.mutex')}</span>
                {withColon('')}
              </span>
              <span className="font-semibold">
                {owner === null || owner === undefined
                  ? t('mon.free')
                  : t('mon.heldBy', { who: names[owner]! })}
              </span>
            </p>
            <div className="m-0 flex items-center gap-2">
              <span className="text-muted">{withColon(t('mon.entry'))}</span>
              {chips(names, state.entryQueues.m ?? []) ?? (
                <span className="text-muted">{t('mon.none')}</span>
              )}
            </div>
            {scn.cvs.map((cv) => (
              <div key={cv} className="m-0 flex items-center gap-2">
                <span className="text-muted">{withColon(t('mon.cv', { cv }))}</span>
                {chips(names, state.cvQueues[cv] ?? []) ?? (
                  <span className="text-muted">{t('mon.none')}</span>
                )}
              </div>
            ))}
          </div>
          <ul className="m-0 flex list-none flex-wrap items-center gap-x-5 gap-y-1 p-0">
            {Object.entries(state.vars).map(([name, value]) => (
              <li key={name} className="font-mono text-sm font-semibold">
                {t('mon.var', { name, value })}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        {names.map((name, th) => {
          const ops = scn.threads[th]!;
          const me = state.threads[th]!;
          const status = threadStatus(id, state, th);
          const label = status === 'done' ? 'done' : me.status;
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
                  {t(`thread.status.${label}` as StringKey)}
                </span>
              </p>
              <p className="m-0 text-xs text-muted">
                {t('thread.round', { n: Math.min(me.iter + 1, ROUNDS), max: ROUNDS })}
                {/* `int my = gen;` lives in the loop body: no value until it runs this round */}
                {me.locals.my !== undefined &&
                  ops.some((op, i) => op.kind === 'copy' && ran[th]!.has(i)) && (
                    <> · {t('thread.my', { n: me.locals.my })}</>
                  )}
              </p>
              <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[10.5px] leading-4">
                {ops.map((op, i) => {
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
                          : ran[th]!.has(i)
                            ? 'border-transparent text-muted line-through'
                            : 'border-border'
                      }`}
                    >
                      <span aria-hidden="true" className="w-2.5 shrink-0">
                        {isNext ? '▶' : ''}
                      </span>
                      <span className="w-4 shrink-0 text-right tabular-nums text-muted">
                        {i + 1}
                      </span>
                      <span className="min-w-0 break-words">{monOpText(op)}</span>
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
    </div>
  );
}
