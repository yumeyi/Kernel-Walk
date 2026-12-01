import { usePunctuation } from '@/i18n/I18nProvider';
import { GUEST_CODE, LEVELS, WALK_REFS, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** CPU mode, the VMCS and (per scenario) the EPT entry or the walk counter. Renders `state` only. */
export function Stage({
  state,
  t,
  scenario,
}: {
  state: State;
  t: T;
  scenario: 'exit' | 'ept' | 'walk';
}) {
  const { withColon } = usePunctuation();
  const root = state.mode === 'root';
  const exit =
    state.exitReason === null
      ? 'vmcs.none'
      : state.exitReason === 'cpuid'
        ? 'vmcs.cpuid'
        : 'vmcs.ept';
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section className="flex flex-col gap-2" aria-label={t('cpu.label')}>
        <h3 className="label m-0">{t('cpu.label')}</h3>
        <p className={`m-0 rounded-lg border-2 px-3 py-2 ${root ? 'border-accent' : 'border-ok'}`}>
          <span className="text-xs text-muted">{withColon(t('cpu.mode'))}</span>
          <span className="font-semibold">{t(root ? 'cpu.root' : 'cpu.nonroot')}</span>
          <br />
          <span className="text-xs text-muted">{withColon(t('cpu.state'))}</span>
          {t(state.guestState === 'loaded' ? 'cpu.loaded' : 'cpu.saved')}
        </p>
        {scenario !== 'walk' && (
          <>
            <h3 className="label m-0">{t('code.label')}</h3>
            <ol className="m-0 flex list-none flex-col gap-0.5 p-0 font-mono text-xs">
              {GUEST_CODE.map((c, i) => (
                <li
                  key={c}
                  className={`rounded px-2 py-1 ${state.line === i ? 'bg-accent/15 ring-1 ring-accent' : 'bg-surface-2'}`}
                >
                  {c}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>
      <section
        className="flex flex-col gap-2"
        aria-label={t(scenario === 'walk' ? 'walk.label' : 'vmcs.label')}
      >
        {scenario !== 'walk' ? (
          <>
            <h3 className="label m-0">{t('vmcs.label')}</h3>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
              <dt className="text-muted">{t('vmcs.exit')}</dt>
              <dd className={`m-0 ${state.exitReason ? 'font-semibold text-warn' : ''}`}>
                {t(exit as StringKey)}
              </dd>
              <dt className="text-muted">RIP</dt>
              <dd className="m-0 font-mono">
                {state.line === null ? '—' : GUEST_CODE[state.line]}
              </dd>
            </dl>
            {state.eptMapped !== null && (
              <p
                className={`m-0 rounded-lg border-2 px-3 py-2 text-xs ${state.eptMapped ? 'border-ok' : 'border-err'}`}
              >
                {withColon(t('ept.label'))}
                <strong>{t(state.eptMapped ? 'ept.present' : 'ept.absent')}</strong>
              </p>
            )}
          </>
        ) : (
          <>
            <h3 className="label m-0">{t('walk.label')}</h3>
            <p className="m-0 font-mono text-2xl font-semibold tabular-nums">
              {t('walk.of', { refs: state.refs ?? 0, total: WALK_REFS })}
            </p>
            <div className="h-2 overflow-hidden rounded bg-surface-2" aria-hidden="true">
              <div
                className="h-full bg-accent transition-[width]"
                style={{ width: `${((state.refs ?? 0) / WALK_REFS) * 100}%` }}
              />
            </div>
            <p className="m-0 text-xs text-muted">{t('walk.native', { n: LEVELS })}</p>
          </>
        )}
      </section>
    </div>
  );
}
