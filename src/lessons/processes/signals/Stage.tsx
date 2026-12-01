import { usePunctuation } from '@/i18n/I18nProvider';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon, joinList } = usePunctuation();
  const sigs = Object.entries(state.dispo);
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section
        aria-label={t('proc.title')}
        className={`rounded-lg border-2 px-3 py-2 ${state.alive ? (state.inHandler ? 'border-warn' : 'border-ok') : 'border-border bg-surface-2 text-muted'}`}
      >
        <h3 className="label m-0 mb-1">{t('proc.title')}</h3>
        <p className="m-0 font-semibold">{t(state.alive ? 'proc.alive' : 'proc.dead')}</p>
        <p className="m-0 text-xs">{t(`doing.${state.doing}` as StringKey)}</p>
        {state.handled > 0 && (
          <p className="m-0 mt-1 text-xs">{t('handled', { n: state.handled })}</p>
        )}
      </section>
      <section aria-label={t('tbl.title')} className="rounded-lg bg-surface px-3 py-2">
        <h3 className="label m-0 mb-1">{t('tbl.title')}</h3>
        <ul className="m-0 list-none p-0 text-xs tabular-nums">
          {sigs.length === 0 ? (
            <li className="text-muted">
              {withColon(t('tbl.dispo'))}
              {t('dispo.default')}
            </li>
          ) : (
            sigs.map(([k, v]) => (
              <li key={k}>
                {withColon(k)}
                {t(`dispo.${v}` as StringKey)}
              </li>
            ))
          )}
        </ul>
        <p className="m-0 mt-1 text-xs">
          {withColon(t('mask.title'))}
          <span className={state.mask.length ? 'font-mono' : undefined}>
            {joinList(state.mask) || t('none')}
          </span>
        </p>
        <p className={`m-0 text-xs ${state.pending.length ? 'font-semibold text-warn' : ''}`}>
          {withColon(t('pending.title'))}
          <span className={state.pending.length ? 'font-mono' : undefined}>
            {joinList(state.pending) || t('none')}
          </span>
        </p>
      </section>
      <section
        aria-label={t('out.title')}
        className="rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs md:col-span-2"
      >
        <h3 className="label m-0 mb-1 font-sans">{t('out.title')}</h3>
        {state.output.length === 0 ? (
          <p className="m-0 text-muted">$</p>
        ) : (
          state.output.map((l, i) => <div key={i}>{l}</div>)
        )}
      </section>
    </div>
  );
}
