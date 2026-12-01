import { PATH, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const chips = (list: string[]) =>
    list.length === 0 ? (
      <span className="text-xs text-muted">{t('stage.none')}</span>
    ) : (
      list.map((x) => (
        <span
          key={x}
          className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
            state.touched === x ? 'border-accent bg-accent/15' : 'border-border bg-surface-2'
          }`}
        >
          {x}
        </span>
      ))
    );
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('stage.path')}</p>
        <p className="m-0 font-mono">
          {PATH.map((p) => (
            <span key={p}>
              <span className="text-muted">/</span>
              <span className={state.resolved.includes(p) ? 'font-semibold text-ok' : 'text-muted'}>
                {p}
              </span>
            </span>
          ))}
        </p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stage.reads')}</p>
          <p className="m-0 text-2xl font-semibold tabular-nums text-warn">{state.diskReads}</p>
        </div>
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stage.fd')}</p>
          <p className="m-0 font-mono text-lg">{state.fd ?? '—'}</p>
        </div>
        <div className="rounded-lg border border-border px-3 py-2">
          <p className="label m-0">{t('stage.offset')}</p>
          <p className="m-0 font-mono text-lg">{state.offset}</p>
        </div>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('stage.dcache')}</p>
        <div className="flex flex-wrap gap-1">{chips(state.dentries)}</div>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('stage.buffers')}</p>
        <div className="flex flex-wrap gap-1">{chips(state.buffers)}</div>
      </div>
    </div>
  );
}
