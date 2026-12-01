import { duplicateExecutions, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const dups = duplicateExecutions(state);
  const ids = Object.keys(state.executions).map(Number);
  const isBadDup = (id: number) => state.executions[id]! > 1 && state.ops[id] !== 'getBalance';
  const badDups = ids.filter(isBadDup).length;
  const stats: [StringKey, string | number, boolean?][] = [
    ['stat.counter', state.counter],
    ['stat.sees', state.clientSees ?? t('stat.none')],
    ['stat.messages', state.messages],
    ['stat.dups', dups, badDups > 0],
  ];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {stats.map(([k, v, bad]) => (
          <div
            key={k}
            className={`rounded-lg border px-3 py-1.5 ${bad ? 'border-err' : 'border-border'}`}
          >
            <dt className="text-[11px] text-muted">{t(k)}</dt>
            <dd className={`m-0 text-xl font-semibold tabular-nums ${bad ? 'text-err' : ''}`}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <section aria-label={t('calls.title')} className="rounded-lg bg-surface px-3 py-2">
        <h3 className="label m-0 mb-1">{t('calls.title')}</h3>
        {ids.length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('calls.none')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-xs">
            {ids.map((id) => (
              <li
                key={id}
                className={`rounded border px-2 py-0.5 ${isBadDup(id) ? 'border-err font-semibold text-err' : state.executions[id]! > 1 ? 'border-warn/60 text-warn' : 'border-border'} ${state.last === id ? 'ring-2 ring-accent' : ''}`}
              >
                {t('calls.exec', { id, n: state.executions[id]! })}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
