import { usePunctuation } from '@/i18n/I18nProvider';
import { GUEST_CODE, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Real CPU, the interrupt flag as seen from both sides, and the guest code. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = usePunctuation();
  const kernel = state.cpu === 'kernel';
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section className="flex flex-col gap-2" aria-label={t('code.label')}>
        <h3 className="label m-0">{t('code.label')}</h3>
        <ol className="m-0 flex list-none flex-col gap-0.5 p-0 font-mono text-xs">
          {GUEST_CODE.map((c, i) => (
            <li
              key={i}
              className={`flex justify-between gap-2 rounded px-2 py-1 ${
                state.line === i ? 'bg-accent/15 ring-1 ring-accent' : 'bg-surface-2'
              }`}
            >
              <span>{c.text}</span>
              {c.kind !== 'normal' && (
                <span
                  className={`font-sans text-[10px] ${c.kind === 'sensitive' ? 'text-err' : 'text-warn'}`}
                >
                  {t(`code.${c.kind}` as StringKey)}
                </span>
              )}
            </li>
          ))}
        </ol>
        {state.cache > 0 && (
          <p className="m-0 text-xs text-muted">{t('code.cache', { n: state.cache })}</p>
        )}
      </section>
      <section className="flex flex-col gap-2" aria-label={t('cpu.label')}>
        <h3 className="label m-0">{t('cpu.label')}</h3>
        <p
          className={`m-0 rounded-lg border-2 px-3 py-2 ${kernel ? 'border-accent' : 'border-border'}`}
        >
          <span className="text-xs text-muted">{withColon(t('cpu.mode'))}</span>
          <span className="font-semibold">{t(kernel ? 'cpu.kernel' : 'cpu.user')}</span>
          {!kernel && state.runner === 'guest' && (
            <span className="block text-[11px] text-muted">{t('cpu.deprivNote')}</span>
          )}
          <br />
          <span className="text-xs text-muted">{withColon(t('cpu.runner'))}</span>
          {t(`runner.${state.runner}` as StringKey)}
        </p>
        <h3 className="label m-0">{t('flags.label')}</h3>
        <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 font-mono text-xs">
          <dt className="font-sans text-muted">{t('flags.virtual')}</dt>
          <dd className="m-0 font-semibold">{state.vif}</dd>
          <dt className="font-sans text-muted">{t('flags.real')}</dt>
          <dd className="m-0">{state.rif}</dd>
        </dl>
        {state.seen !== null && <p className="m-0 text-xs">{t('flags.seen', { v: state.seen })}</p>}
        {state.verdict && (
          <p
            className={`m-0 text-sm font-semibold ${state.verdict === 'ok' ? 'text-ok' : 'text-err'}`}
          >
            {t(`verdict.${state.verdict}` as StringKey)}
          </p>
        )}
      </section>
    </div>
  );
}
