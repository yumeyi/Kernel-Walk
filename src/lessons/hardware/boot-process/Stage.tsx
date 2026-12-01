import { useI18n } from '@/i18n/I18nProvider';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const mode =
    state.running === 'off'
      ? 'off'
      : state.userSpace
        ? 'user'
        : state.phase === 'kernel' || state.phase === 'init'
          ? 'kernel'
          : 'firmware';
  return (
    <div className="grid gap-3 text-sm sm:grid-cols-2">
      <div className="rounded-lg border-2 border-accent bg-accent/10 px-3 py-2">
        <p className="label m-0">{t('run.title')}</p>
        <p className="m-0 text-base font-semibold">{t(`run.${state.running}` as StringKey)}</p>
        {state.from && (
          <p className="m-0 text-xs text-muted">{t(`from.${state.from}` as StringKey)}</p>
        )}
        <p className="m-0 mt-1 text-xs">
          {withColon(t('mode.title'))}
          <strong>{t(`mode.${mode}` as StringKey)}</strong>
        </p>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('ram.title')}</p>
        {state.inRam.length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('ram.empty')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {state.inRam.map((x) => (
              <li key={x} className="rounded border border-border bg-surface-2 px-2 py-0.5 text-xs">
                {t(`ram.${x}` as StringKey)}
              </li>
            ))}
          </ul>
        )}
        <p className="m-0 mt-2 text-xs">
          {withColon(t('root.title'))}
          <strong className={state.rootMounted ? 'text-ok' : 'text-muted'}>
            {t(state.rootMounted ? 'root.yes' : 'root.no')}
          </strong>
        </p>
      </div>
    </div>
  );
}
