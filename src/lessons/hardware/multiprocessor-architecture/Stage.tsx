import { useI18n } from '@/i18n/I18nProvider';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const TONE: Record<string, string> = {
  M: 'border-err bg-err/10',
  E: 'border-ok bg-ok/10',
  S: 'border-accent bg-accent/10',
  I: 'border-dashed border-border bg-surface',
};

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid grid-cols-2 gap-3">
        {state.states.map((st, i) => (
          <section
            key={i}
            aria-label={t('core.title', { n: i + 1 })}
            className="rounded-lg bg-surface px-3 py-2"
          >
            <h3 className="label m-0 mb-1">{t('core.title', { n: i + 1 })}</h3>
            <div className={`rounded-lg border-2 px-3 py-2 ${TONE[st]}`}>
              <p className="m-0 text-xs text-muted">{t('core.cache')}</p>
              <p className="m-0 text-base font-semibold">
                {t(`state.${st}` as StringKey)}{' '}
                <span className="font-mono text-xs text-muted">({st})</span>
              </p>
              <p className="m-0 font-mono text-xs">
                {state.data[i] === null ? '—' : `v${state.data[i]}`}
              </p>
              <p className="m-0 text-[11px] text-muted">{t(`state.${st}.note` as StringKey)}</p>
            </div>
          </section>
        ))}
      </div>
      <div
        className={`rounded-lg border-2 px-3 py-1.5 text-center ${state.bus ? 'border-accent bg-accent/15 font-semibold' : 'border-border bg-surface-2 text-muted'}`}
      >
        {withColon(t('bus.title'))}
        {state.bus ?? t('bus.idle')}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('memory.title')}</p>
          <p className="m-0 tabular-nums">{t('memory.version', { v: state.memory })}</p>
        </div>
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stat.traffic')}</p>
          <p className="m-0 text-xl font-semibold tabular-nums">{state.traffic}</p>
        </div>
      </div>
    </div>
  );
}
