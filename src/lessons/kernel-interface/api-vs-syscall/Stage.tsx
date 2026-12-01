import { SYSCALL_NS, funcById, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const f = funcById(state.func);
  return (
    <div className="flex flex-col gap-3 text-sm">
      {/* code and strace lines wrap on phones instead of scrolling inside the stage */}
      <pre className="m-0 whitespace-pre-wrap break-words rounded-lg bg-surface-2 px-3 py-2 font-mono text-xs">
        {f.call}
      </pre>
      <section aria-label={t('strace.title')} className="rounded-lg bg-surface px-3 py-2">
        <h3 className="label m-0 mb-1">{t('strace.title')}</h3>
        {state.shown.length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('strace.empty')}</p>
        ) : (
          <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-xs">
            {state.shown.map((line, i) => (
              <li
                key={i}
                className={`break-words rounded px-1 ${state.phase === 'syscalls' && i === state.shown.length - 1 ? 'bg-accent/15' : ''}`}
              >
                {line}
              </li>
            ))}
          </ol>
        )}
      </section>
      <dl className="m-0 grid grid-cols-2 gap-2">
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.calls')}</dt>
          <dd className="m-0 text-xl font-semibold tabular-nums">
            {state.shown.length}
            {state.phase === 'done' ? '' : ` / ${state.total}`}
          </dd>
        </div>
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.time')}</dt>
          <dd className="m-0 text-xl font-semibold tabular-nums">{state.ns} ns</dd>
        </div>
      </dl>
      <p className="m-0 text-xs text-muted">{t('stat.note', { ns: f.userNs, sys: SYSCALL_NS })}</p>
    </div>
  );
}
