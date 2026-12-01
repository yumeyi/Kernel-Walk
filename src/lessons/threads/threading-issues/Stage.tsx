import type { ProcView, State, ThreadState, Var } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const BORDER: Record<ThreadState, string> = {
  running: 'border-ok',
  blocked: 'border-warn',
  dead: 'border-border opacity-60',
  absent: 'border-dashed border-border text-muted',
};

const VAR_VALUE_KEY: Record<string, StringKey> = {
  free: 'val.free',
  'held by T1': 'val.heldByT1',
  'locked by T1': 'val.lockedByT1',
  'locked by T1 (gone!)': 'val.lockedByT1Gone',
};

function Vars({ vars, t }: { vars: Var[]; t: T }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
      {vars.map((v) => {
        const key = VAR_VALUE_KEY[v.value];
        return (
          <div key={v.name} className="contents">
            <dt className="font-mono text-muted">{v.name}</dt>
            <dd className={key ? 'm-0' : 'm-0 font-mono'}>{key ? t(key) : v.value}</dd>
          </div>
        );
      })}
    </dl>
  );
}

function Process({ proc, index, t }: { proc: ProcView; index: number; t: T }) {
  return (
    <section
      className="rounded-lg border-2 border-border bg-surface p-3"
      aria-label={t('proc.title', { n: index + 1 })}
    >
      <p className="label mb-2">{t('proc.title', { n: index + 1 })}</p>
      <ul className="m-0 mb-2 flex list-none flex-wrap gap-2 p-0">
        {proc.threads.map((th) => (
          <li
            key={th.name}
            className={`min-w-[8rem] rounded-lg border-2 bg-surface-2 px-2 py-1 text-xs ${BORDER[th.state]}`}
          >
            <p className="m-0 font-mono text-sm font-semibold">{th.name}</p>
            <p className="m-0 text-muted">{t(`thread.${th.state}` as StringKey)}</p>
            {th.badge && <p className="m-0 font-medium">{t(th.badge)}</p>}
            {th.vars.length > 0 && (
              <div className="mt-1 border-t border-border/60 pt-1">
                <p className="m-0 text-[10px] text-muted">{t('thread.vars')}</p>
                <Vars vars={th.vars} t={t} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {proc.vars.length > 0 && (
        <div className="rounded border border-border bg-surface-2 p-2">
          <p className="m-0 mb-1 text-[10px] text-muted">{t('proc.shared')}</p>
          <Vars vars={proc.vars} t={t} />
        </div>
      )}
    </section>
  );
}

export function Stage({ state, t }: { state: State; t: T }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {state.procs.map((p, i) => (
          <Process key={p.name} proc={p} index={i} t={t} />
        ))}
      </div>
      <section aria-label={t('out.title')}>
        <p className="label mb-1.5">{t('out.title')}</p>
        <pre className="m-0 min-h-[3rem] overflow-x-auto rounded-lg border border-border bg-surface-2 p-2 font-mono text-xs">
          {state.output.length ? state.output.join('\n') : t('out.empty')}
        </pre>
      </section>
    </div>
  );
}
