import type { State, WorkerState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const BORDER: Record<WorkerState, string> = {
  none: 'border-dashed border-border text-muted',
  ready: 'border-accent',
  running: 'border-ok',
  finished: 'border-warn',
  reaped: 'border-border opacity-70',
  detached: 'border-ok border-dashed',
  killed: 'border-err',
};

export function Stage({ state, t }: { state: State; t: T }) {
  const hasSlots = state.slots.length > 0;
  const showVars = state.hasI || hasSlots;
  return (
    <div className="flex flex-col gap-3">
      <div className={`grid gap-3 ${showVars ? 'sm:grid-cols-2' : ''}`}>
        <section
          className={`rounded-lg border-2 p-3 ${state.main === 'running' ? 'border-ok' : state.main === 'joining' ? 'border-warn' : 'border-border'}`}
          aria-label={t('main.title')}
        >
          <p className="label mb-1">{t('main.title')}</p>
          <p className="m-0 text-sm font-medium">
            {state.main === 'joining'
              ? t('main.joining', { t: state.joinTarget ?? '' })
              : t(`main.${state.main}` as StringKey)}
          </p>
          <p className="m-0 mt-1 text-xs text-muted">
            {state.alive ? t('process.alive') : t('process.dead')}
          </p>
        </section>
        {showVars && (
          <section
            className="rounded-lg border border-border bg-surface-2 p-3"
            aria-label={t('mem.title')}
          >
            <p className="label mb-1">{t('mem.title')}</p>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-sm">
              {state.hasI && (
                <>
                  <dt className="text-muted">{t('mem.i')}</dt>
                  <dd className="m-0">{state.i ?? t('mem.none')}</dd>
                </>
              )}
              {hasSlots && (
                <>
                  <dt className="text-muted">{t('mem.slot')}</dt>
                  {/* i18n-ok: a C array value such as [1, 2, 3] */}
                  <dd className="m-0">[{state.slots.map((v) => v ?? '?').join(', ')}]</dd>
                </>
              )}
            </dl>
          </section>
        )}
      </div>
      <section aria-label={t('workers.title')}>
        <p className="label mb-1.5">{t('workers.title')}</p>
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
          {state.workers.map((w) => (
            <li
              key={w.name}
              className={`rounded-lg border-2 bg-surface p-2 text-xs ${BORDER[w.state]}`}
            >
              <p className="m-0 font-mono text-sm font-semibold">{w.name}</p>
              <p className="m-0">{t(`worker.${w.state}` as StringKey)}</p>
              {w.arg && (
                <p className="m-0">
                  {t('worker.arg')} = <span className="font-mono">{w.arg}</span>
                </p>
              )}
              {w.seen !== null && (
                <p className="m-0">
                  {t('worker.sees')} <span className="font-mono">{w.seen}</span>
                </p>
              )}
              {w.result !== null && (
                <p className="m-0">
                  {t('worker.returns')} <span className="font-mono">{w.result}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section aria-label={t('out.title')}>
        <p className="label mb-1.5">{t('out.title')}</p>
        <pre className="m-0 min-h-[3.5rem] overflow-x-auto rounded-lg border border-border bg-surface-2 p-2 font-mono text-xs">
          {state.output.length ? state.output.join('\n') : t('out.empty')}
        </pre>
      </section>
    </div>
  );
}
