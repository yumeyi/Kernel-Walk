import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const rings: { id: '0' | '1' | '3'; active: boolean }[] = [
    { id: '0', active: state.ring === 0 },
    { id: '1', active: false },
    { id: '3', active: state.ring === 3 },
  ];
  return (
    <div className="grid gap-3 text-sm sm:grid-cols-2">
      <section
        className={`rounded-lg border-2 px-3 py-2 ${state.kernel ? 'border-err bg-err/5' : 'border-ok bg-ok/5'}`}
      >
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted">{t('cpu.mode')}</dt>
          <dd className="m-0 font-semibold">
            {state.kernel ? `0 — ${t('cpu.kernel')}` : `1 — ${t('cpu.user')}`}
          </dd>
          <dt className="text-muted">{t('cpu.ring')}</dt>
          <dd className="m-0 font-mono">{state.ring}</dd>
          <dt className="text-muted">{t('cpu.running')}</dt>
          <dd className="m-0">{t(`run.${state.running}` as StringKey)}</dd>
          <dt className="text-muted">{t('cpu.instr')}</dt>
          <dd className="m-0">
            {state.instr ? (
              <>
                {/* only the mnemonic is monospace; the outcome is prose (zh-TW) */}
                <span className="font-mono">{state.instr.name}</span> ·{' '}
                <span
                  className={
                    state.instr.outcome === 'fault'
                      ? 'font-semibold text-err'
                      : state.instr.outcome === 'trying'
                        ? 'text-warn'
                        : 'text-ok'
                  }
                >
                  {t(`cpu.${state.instr.outcome}` as StringKey)}
                </span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </dl>
        {state.killed && <p className="m-0 mt-2 font-semibold text-err">{t('cpu.killed')}</p>}
      </section>
      <section aria-label={t('ring.title')} className="rounded-lg bg-surface px-3 py-2">
        <h3 className="label m-0 mb-1">{t('ring.title')}</h3>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {rings.map((r) => (
            <li
              key={r.id}
              className={`rounded border-2 px-3 py-1.5 ${r.active ? 'border-accent bg-accent/15 font-semibold' : 'border-border text-muted'}`}
            >
              {t(`ring.${r.id}` as StringKey)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
