import { procFill, procInk } from '@/components/procColor';
import { progOpText } from '@/engine/semProgram';
import { ROUNDS, scenario, threadStatus, varText, type ScenarioId, type State } from './engine';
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
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('vars.title')}>
        <p className="label m-0 mb-2">{t('vars.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
          {Object.entries(state.vars).map(([k, v]) => (
            <li key={k} className="flex items-baseline gap-2">
              <span className="font-mono text-sm text-muted">{k}</span>
              <span className="font-mono text-xl font-bold">{varText(id, k, v)}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="grid gap-3 md:grid-cols-3">
        {scn.names.map((name, th) => {
          const ops = scn.threads[th]!;
          const me = state.threads[th]!;
          const status = threadStatus(id, state, th);
          const inside = state.inside[th] === 'cs';
          const label = status === 'done' ? 'done' : inside ? 'cs' : me.spinning ? 'spin' : 'ok';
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
                    inside
                      ? 'border-warn/60 bg-warn/15 text-warn'
                      : me.spinning
                        ? 'border-err/50 bg-err/10 text-err'
                        : 'border-border text-muted'
                  }`}
                >
                  {t(`thread.state.${label}` as StringKey)}
                </span>
              </p>
              <p className="m-0 text-xs text-muted">
                {t('thread.round', { n: Math.min(me.iter + 1, ROUNDS), max: ROUNDS })}
                {/* back at the first op of a new round, `my` still holds the previous round's ticket */}
                {me.locals.my !== undefined && !(me.pc === 0 && status !== 'done') && (
                  <> · {t('thread.ticket', { n: me.locals.my })}</>
                )}
              </p>
              <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[11px] leading-4">
                {ops.map((op, i) => {
                  const isNext = status !== 'done' && i === me.pc;
                  return (
                    <li
                      key={i}
                      aria-current={isNext ? 'step' : undefined}
                      className={`flex items-start gap-2 rounded border px-2 py-1 ${
                        isNext
                          ? inside
                            ? 'border-warn bg-warn/15 font-semibold'
                            : 'border-accent bg-accent/10 font-semibold'
                          : 'border-border'
                      }`}
                    >
                      <span aria-hidden="true" className="w-3 shrink-0">
                        {isNext ? '▶' : ''}
                      </span>
                      <span className="min-w-0 break-words">{progOpText(op)}</span>
                    </li>
                  );
                })}
              </ol>
              <button
                type="button"
                className="btn btn-primary"
                disabled={status === 'done' || full}
                onClick={() => onStep(th)}
              >
                {status === 'done' ? t('thread.finished') : t('thread.step', { who: name })}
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
      <p className="m-0 text-xs text-muted">
        {t('stat.overtakes', { n: state.counters.overtakes ?? 0 })}
      </p>
    </div>
  );
}
