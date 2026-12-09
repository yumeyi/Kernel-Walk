import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const f = state.focus;
  // after a miss nothing is current, but the compared entries / visited nodes stay shaded
  const done = state.scanned;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stat.compares')}</p>
          <p className="m-0 text-2xl font-semibold tabular-nums">{state.compares}</p>
        </div>
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stat.reads')}</p>
          <p className="m-0 text-2xl font-semibold tabular-nums text-warn">{state.reads}</p>
        </div>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        {state.method === 'linear' && (
          <>
            <p className="label m-0 mb-1">{t('stage.entries')}</p>
            <ul className="m-0 flex list-none flex-wrap gap-[3px] p-0" aria-hidden="true">
              {Array.from({ length: state.n }, (_, i) => (
                <li
                  key={i}
                  className={`h-3 w-3 rounded-sm border border-border ${
                    f?.a === i + 1
                      ? 'bg-accent'
                      : (f && i + 1 < f.a) || (done && i + 1 < done.a)
                        ? 'bg-accent/30'
                        : 'bg-surface-2'
                  }`}
                />
              ))}
            </ul>
          </>
        )}
        {state.method === 'hash' && (
          <>
            <p className="label m-0 mb-1">{t('stage.buckets')}</p>
            <ul className="m-0 flex list-none flex-wrap items-end gap-[3px] p-0" aria-hidden="true">
              {state.chains.map((c, i) => (
                <li
                  key={i}
                  title={t('stage.bucketTip', { i, n: c })}
                  className={`w-2.5 rounded-sm ${
                    f?.a === i ? 'bg-accent' : done?.a === i ? 'bg-accent/30' : 'bg-muted/40'
                  }`}
                  style={{ height: `${6 + c * 8}px` }}
                />
              ))}
            </ul>
          </>
        )}
        {state.method === 'btree' && (
          <>
            <p className="label m-0 mb-1">{t('stage.levels')}</p>
            <ol className="m-0 flex list-none flex-col gap-1 p-0">
              {state.levels.map((n, i) => (
                <li key={i} className="flex flex-wrap items-center gap-1 text-xs">
                  <span className="w-28 text-muted">{t('stage.level', { i: i + 1, n })}</span>
                  {Array.from({ length: Math.min(n, 64) }, (_, j) => (
                    <span
                      key={j}
                      className={`h-3 w-3 rounded-sm border border-border ${
                        f?.a === i && f.b === j
                          ? 'bg-accent'
                          : // only the node read at each level passed (Fix16 L-U22-05)
                            state.path[i] === j && (!f || i < f.a)
                            ? 'bg-accent/30'
                            : 'bg-surface-2'
                      }`}
                    />
                  ))}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </div>
  );
}
