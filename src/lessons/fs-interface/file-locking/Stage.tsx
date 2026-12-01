import { procFill } from '@/components/procColor';
import { PROCS, statusOf, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const BADGE: Record<string, string> = {
  idle: 'border-border text-muted',
  shared: 'border-ok/60 text-ok',
  exclusive: 'border-err/60 text-err',
  waiting: 'border-warn/60 text-warn',
};

export function Stage({ state, t }: { state: State; t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-3">
        {PROCS.map((p, i) => {
          const st = statusOf(state, i);
          return (
            <div
              key={p}
              className={`rounded-lg border-2 bg-surface px-3 py-2 ${state.last === i ? 'ring-2 ring-accent' : ''}`}
              style={{ borderColor: procFill(i) }}
            >
              <p className="m-0 text-sm font-semibold">{t('proc.title', { p })}</p>
              <span
                className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${BADGE[st]}`}
              >
                {t(`status.${st}` as StringKey)}
              </span>
            </div>
          );
        })}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="rounded-lg bg-surface-2 px-3 py-2 text-sm">
          <p className="label m-0">{t('queue.title')}</p>
          {state.waiters.length === 0 ? (
            <p className="m-0 text-xs text-muted">{t('queue.empty')}</p>
          ) : (
            <ol className="m-0 list-decimal pl-5 text-xs">
              {state.waiters.map((w, i) => (
                <li key={i}>
                  {PROCS[w.proc]} — {t(`status.${w.lock}` as StringKey)}
                </li>
              ))}
            </ol>
          )}
        </div>
        <div
          className={`rounded-lg border-2 px-3 py-2 text-sm ${state.torn ? 'border-err' : 'border-ok'}`}
        >
          <p className="m-0 font-mono text-sm font-semibold">{t('file.title')}</p>
          <p className={`m-0 text-xs ${state.torn ? 'text-err' : 'text-ok'}`}>
            {state.torn ? t('file.torn') : t('file.ok')}
          </p>
        </div>
      </div>
    </div>
  );
}
