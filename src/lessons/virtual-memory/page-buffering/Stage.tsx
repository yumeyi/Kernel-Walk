import type { BufferState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, pool, t }: { state: BufferState; pool: number; t: T }) {
  const free = state.frames.filter((f) => f.state !== 'resident').length;
  return (
    <div className="flex flex-col gap-2" role="group" aria-label={t('diagram.label')}>
      <p className="label m-0">{t('fr.title')}</p>
      <p className="m-0 text-xs" role="status">
        {pool > 0 ? t('fr.freePool', { n: free, p: pool }) : t('fr.freeCount', { n: free })}
        {pool > 0 && free < pool && (
          <span className="ml-1 rounded bg-warn/25 px-1">{t('fr.low')}</span>
        )}
      </p>
      <ol className="m-0 grid list-none grid-cols-2 gap-1.5 p-0 text-xs sm:grid-cols-4">
        {state.frames.map((fr, f) => {
          const on = state.frame === f;
          return (
            <li
              key={f}
              aria-current={on ? 'true' : undefined}
              className={`flex min-h-[4.5rem] flex-col gap-1 rounded-md border-2 px-2 py-1.5 ${
                on
                  ? 'border-accent bg-accent/10'
                  : fr.state === 'resident'
                    ? 'border-border bg-surface-2'
                    : 'border-dashed border-border'
              }`}
            >
              <span className="text-muted">{t('fr.frame', { n: f })}</span>
              {fr.state === 'empty' && <span className="text-muted">{t('fr.empty')}</span>}
              {fr.state === 'free' && (
                <span className="rounded bg-text/[0.08] px-1">{t('fr.free', { p: fr.page })}</span>
              )}
              {fr.state === 'resident' && (
                <>
                  <span className="font-semibold">{t('fr.page', { p: fr.page })}</span>
                  <span className="flex flex-wrap gap-1">
                    {fr.dirty && <span className="rounded bg-warn/25 px-1">{t('fr.dirty')}</span>}
                    {fr.untouchedPrefetch && (
                      <span className="rounded bg-accent/20 px-1">{t('fr.prefetched')}</span>
                    )}
                  </span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
