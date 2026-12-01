import { useI18n } from '@/i18n/I18nProvider';
import { procFill } from '@/components/procColor';
import { freshness, master, USERS, view, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Chips({ tokens }: { tokens: readonly string[] }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {tokens.map((tok, i) => (
        <span key={i} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">
          {tok}
        </span>
      ))}
    </span>
  );
}

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const live = master(state);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg border-2 border-border bg-surface px-3 py-2">
        <p className="label m-0 mb-1">
          {t('shared.title')}
          {state.mode === 'immutable' && (
            <> · {t('shared.version', { n: state.versions.length })}</>
          )}
        </p>
        <Chips tokens={live} />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {USERS.map((u, i) => {
          const v = view(state, u);
          const fr = freshness(state, u);
          return (
            <div
              key={u}
              className={`rounded-lg border-2 bg-surface px-3 py-2 ${state.seen?.user === u ? 'ring-2 ring-accent' : ''}`}
              style={{ borderColor: procFill(i) }}
            >
              <p className="m-0 mb-1 font-semibold">{t('user.title', { u })}</p>
              {v === null ? (
                <p className="m-0 text-xs text-muted">{t('user.closed')}</p>
              ) : (
                <>
                  <p className="m-0 mb-1 text-xs text-muted">{t('user.open')}</p>
                  <Chips tokens={v} />
                  {fr === 'stale' && (
                    <span className="ml-2 text-[11px] text-warn">≠ {t('shared.title')}</span>
                  )}
                  {fr === 'ahead' && (
                    <span className="ml-2 text-[11px] text-muted">{t('user.ahead')}</span>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
      <p className="m-0 text-xs">
        <strong>{withColon(t('lost.title'))}</strong>
        {state.lost.length === 0 ? (
          t('lost.none')
        ) : (
          <span className="font-mono text-err">{state.lost.join(' ')}</span>
        )}
      </p>
    </div>
  );
}
