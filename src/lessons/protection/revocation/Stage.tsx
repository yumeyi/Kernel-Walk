import { DOMS, OWNER, isRefusedStale, statusOf, type State, type Status } from './engine';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Params) => string;

const TONE: Record<Status, string> = {
  none: 'text-muted',
  valid: 'text-ok',
  pending: 'text-warn',
  stale: 'text-warn',
  dead: 'text-err',
};
const ICON: Record<Status, string> = {
  none: '○',
  valid: '✓',
  pending: '!',
  stale: '⏱',
  dead: '✗',
};

/** One card per domain; renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="label m-0">{t('col.holders')}</h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {DOMS.map((d) => {
          const st = statusOf(state, d);
          const cap = state.caps.find((c) => c.holder === d);
          const hit = state.last?.dom === d;
          return (
            <div
              key={d}
              className={`rounded-lg border-2 bg-surface px-3 py-2 ${
                hit ? (state.last!.ok ? 'border-ok' : 'border-err') : 'border-border'
              }`}
            >
              <p className="m-0 text-sm font-semibold">
                {d}
                {d === OWNER && (
                  <span className="ml-1 text-xs font-normal text-muted">({t('dom.owner')})</span>
                )}
              </p>
              <p className={`m-0 text-xs ${TONE[st]}`}>
                <span aria-hidden="true">{ICON[st]} </span>
                {t(isRefusedStale(state, d) ? 'status.staleDenied' : (`status.${st}` as StringKey))}
              </p>
              {cap && (
                <p className="m-0 text-xs text-muted">
                  {state.method === 'indirect' && t('info.group', { group: cap.group })}
                  {state.method === 'key' && t('info.key', { key: cap.key })}
                </p>
              )}
            </div>
          );
        })}
      </div>
      {state.method === 'key' && (
        <p className="m-0 text-xs">{t('info.master', { key: state.masterKey })}</p>
      )}
      {state.method === 'reacq' && (
        <p className="m-0 text-xs">
          {t('info.denied', { list: state.denied.length ? [...state.denied] : '–' })}
        </p>
      )}
    </div>
  );
}
