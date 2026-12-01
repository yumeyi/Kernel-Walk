import { Fragment } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { EXPORTED, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Symbol names in monospace, separated by the locale's list separator (outside the mono font). */
function Symbols({ names }: { names: readonly string[] }) {
  const sep = useI18n().t('punct.list');
  if (names.length === 0) return <>—</>;
  return names.map((n, i) => (
    <Fragment key={n}>
      {i > 0 && sep}
      <span className="font-mono">{n}</span>
    </Fragment>
  ));
}

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  return (
    <div className="flex flex-col gap-3 text-sm">
      <section
        aria-label={t('shell.title')}
        className="rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs"
      >
        <p className="label m-0 mb-1 font-sans">{t('shell.title')}</p>
        {state.shell ? (
          <>
            <p className="m-0">$ {state.shell.cmd}</p>
            {state.shell.result && (
              <p
                // success prints nothing; '$' is just the next prompt
                className={`m-0 ${state.shell.result === '$' ? 'text-muted' : state.shell.result.startsWith('insmod:') || state.shell.result.startsWith('rmmod:') ? 'text-err' : 'text-ok'}`}
              >
                {state.shell.result}
              </p>
            )}
          </>
        ) : (
          <p className="m-0 text-muted">{t('shell.empty')}</p>
        )}
      </section>
      <section
        aria-label={t('kernel.title')}
        className="rounded-lg border-2 border-accent px-3 py-2"
      >
        <p className="label m-0 mb-1">{t('kernel.title')}</p>
        <p className="m-0 mb-1 text-xs text-muted">
          {withColon(t('kernel.exports'))}
          <Symbols names={EXPORTED} />
        </p>
        <div
          className={`rounded-lg border-2 px-3 py-2 ${state.loaded ? 'border-ok bg-ok/10' : 'border-dashed border-border text-muted'}`}
        >
          <p className="m-0 font-semibold">
            {t('kernel.module')} {state.loaded ? '' : `— ${t('kernel.notLoaded')}`}
          </p>
          {state.loaded && (
            <ul className="m-0 mt-1 list-none p-0 text-xs">
              <li>{t('kernel.memory', { kb: state.memoryKb })}</li>
              <li>
                {withColon(t('kernel.symbols'))}
                <Symbols names={state.resolved} />
              </li>
              {state.registered && <li>{t('kernel.registered')}</li>}
              <li className={state.refcount > 0 ? 'font-semibold text-warn' : ''}>
                {t('kernel.refcount', { n: state.refcount })}
              </li>
            </ul>
          )}
        </div>
      </section>
      <section aria-label={t('log.title')} className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('log.title')}</p>
        {state.log.length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('log.empty')}</p>
        ) : (
          <ul className="m-0 list-none p-0 font-mono text-xs">
            {state.log.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
