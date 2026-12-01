import { workload, type Input, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, input, t }: { state: State; input: Input; t: T }) {
  const accesses = workload(input.workload);
  const stats: [StringKey, number][] = [
    ['stat.hits', state.hits],
    ['stat.misses', state.misses],
    ['stat.reads', state.diskReads],
    ['stat.writes', state.diskWrites],
    ['stat.time', state.time],
  ];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="m-0 grid grid-cols-5 gap-2">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border px-2 py-1.5">
            <dt className="text-[11px] text-muted">{t(k)}</dt>
            <dd className="m-0 text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('cache.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {Array.from({ length: input.cache }, (_, i) => {
            const slot = state.cache[i];
            return (
              <li
                key={i}
                className={`flex h-12 w-14 flex-col items-center justify-center rounded border-2 text-xs ${
                  !slot
                    ? 'border-dashed border-border'
                    : slot.dirty
                      ? 'border-warn bg-warn/10'
                      : slot.pre
                        ? 'border-ok bg-ok/10'
                        : 'border-accent bg-accent/10'
                } ${slot && state.access?.block === slot.block ? 'ring-2 ring-accent' : ''}`}
              >
                {slot ? (
                  <>
                    <span className="font-mono font-semibold">{slot.block}</span>
                    <span className="text-[9px] text-muted">
                      {slot.dirty ? t('cache.dirty') : slot.pre ? t('cache.pre') : ''}
                    </span>
                  </>
                ) : (
                  <span className="text-muted">·</span>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('access.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0 font-mono text-[11px]">
          {accesses.map((a, i) => (
            <li
              key={i}
              className={`rounded px-1 ${i === state.at ? 'bg-accent text-white dark:text-bg' : i < state.at ? 'bg-surface-2 text-muted' : 'border border-border'}`}
            >
              {a.op === 'w' ? 'W' : 'R'}
              {a.block}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
