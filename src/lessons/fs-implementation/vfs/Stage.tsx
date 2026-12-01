import { OBJECTS, READ_FN, SCENARIOS, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const LAYERS = ['app', 'vfs', 'fs', 'device'] as const;

export function Stage({ state, t }: { state: State; t: T }) {
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {LAYERS.map((l) => (
          <li
            key={l}
            className={`rounded-lg border-2 px-3 py-2 ${state.layer === l ? 'border-accent bg-accent/10' : 'border-border bg-surface'}`}
          >
            <span className="font-semibold">{t(`layer.${l}` as StringKey)}</span>
            {state.layer === l && state.fn && (
              <span className="ml-2 font-mono text-xs text-accent">{state.fn}()</span>
            )}
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-3">
        <section aria-label={t('obj.title')} className="rounded-lg bg-surface px-3 py-2">
          <h3 className="label m-0 mb-1">{t('obj.title')}</h3>
          <ul className="m-0 list-none p-0 text-xs leading-6">
            {OBJECTS.map((o) => (
              <li
                key={o}
                className={`rounded px-1.5 ${state.object === o ? 'bg-accent/20 font-semibold' : ''}`}
              >
                {t(`obj.${o}` as StringKey)}
              </li>
            ))}
          </ul>
        </section>
        <section aria-label={t('ops.title')} className="rounded-lg bg-surface px-3 py-2">
          <h3 className="label m-0 mb-1">{t('ops.title')}</h3>
          <ul className="m-0 list-none p-0 font-mono text-xs leading-6">
            {SCENARIOS.map((s) => (
              <li
                key={s}
                className={s === state.scenario ? 'font-semibold text-accent' : 'text-muted'}
              >
                {s} → {READ_FN[s]}
                {s === state.scenario && state.phase === 'fs' ? ` ◀ ${t('ops.current')}` : ''}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
