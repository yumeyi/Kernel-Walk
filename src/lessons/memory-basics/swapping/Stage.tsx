import { useI18n } from '@/i18n/I18nProvider';
import { Metric, MetricGrid } from '@/components/Metric';
import { procFill, procInk } from '@/components/procColor';
import { NAMES, metrics, roundS, type SwapState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: SwapState; t: T }) {
  const { withColon } = useI18n();
  const m = metrics(state);
  const used = state.resident.reduce((a, r) => a + r.mb, 0);
  const idx = (name: string) => NAMES.indexOf(name as (typeof NAMES)[number]);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div>
        <p className="label mb-1">
          {t('mem.title')} · {t('mb', { n: used })} / {t('mb', { n: state.ram })}
        </p>
        <div className="flex h-12 w-full overflow-hidden rounded border border-border bg-surface-2">
          {state.resident.map((r) => (
            <div
              key={r.name}
              className={`flex min-w-0 flex-col items-center justify-center overflow-hidden border-r border-bg text-xs font-semibold leading-tight transition-[width] duration-300 ${
                state.focus === r.name ? 'outline outline-2 -outline-offset-2 outline-accent' : ''
              }`}
              style={{
                width: `${(r.mb / state.ram) * 100}%`,
                background: procFill(idx(r.name)),
                color: procInk(idx(r.name)),
              }}
              title={withColon(r.name) + t('mb', { n: r.mb })}
              role="img"
              aria-label={withColon(r.name) + t('mb', { n: r.mb })}
            >
              <span>{r.name}</span>
              <span className="font-mono text-[0.65rem] font-normal">{r.mb}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded border border-border p-2 text-sm">
        <p className="label mb-1">{t('mem.store')}</p>
        {state.swapped.length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('mem.none')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {state.swapped.map((n) => (
              <li
                key={n}
                className="rounded px-2 py-0.5 font-mono text-xs font-semibold"
                style={{ background: procFill(idx(n)), color: procInk(idx(n)) }}
              >
                {n}
              </li>
            ))}
          </ul>
        )}
      </div>
      <MetricGrid>
        <Metric label={t('st.load')} value={t('s', { n: roundS(state.time.load) })} />
        <Metric label={t('st.swap')} value={t('s', { n: roundS(state.time.swap) })} />
        <Metric label={t('st.cpu')} value={t('s', { n: roundS(state.time.cpu) })} />
        <Metric label={t('st.eff')} value={`${Math.round(m.efficiency * 100)}%`} />
        <Metric label={t('st.moved')} value={t('mb', { n: state.movedMb })} />
        <Metric label={t('st.transfers')} value={state.transfers} />
      </MetricGrid>
    </div>
  );
}
