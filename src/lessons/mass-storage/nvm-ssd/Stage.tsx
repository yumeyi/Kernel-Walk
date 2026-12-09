import { Metric, MetricGrid } from '@/components/Metric';
import { BLOCKS, LOGICAL, PAGES_PER_BLOCK, writeAmplification, type SsdState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const KIND: Record<'free' | 'valid' | 'invalid', string> = {
  free: 'border-border bg-surface-2 text-muted',
  valid: 'border-ok bg-ok/20',
  invalid: 'border-warn bg-warn/20 text-muted line-through',
};

export function Stage({ state, t }: { state: SsdState; t: T }) {
  const wa = writeAmplification(state);
  const spread = Math.max(...state.erases) - Math.min(...state.erases);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div>
        <p className="label mb-1">{t('blocks.title')}</p>
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-4">
          {Array.from({ length: BLOCKS }, (_, b) => (
            <li
              key={b}
              className={`rounded border p-1.5 transition-colors duration-200 ${
                state.victim === b
                  ? 'border-err bg-err/10'
                  : state.active === b
                    ? 'border-accent'
                    : 'border-border'
              }`}
            >
              <p className="m-0 mb-1 flex flex-wrap items-center justify-between gap-x-1 text-[0.7rem]">
                <span className="font-semibold">{t('block.label', { b })}</span>
                <span className="text-muted">{t('block.erased', { n: state.erases[b]! })}</span>
              </p>
              {state.active === b && (
                <p className="m-0 mb-1 text-[0.65rem] text-accent">{t('block.active')}</p>
              )}
              <ol className="m-0 grid list-none grid-cols-2 gap-1 p-0">
                {Array.from({ length: PAGES_PER_BLOCK }, (_, i) => {
                  const p = b * PAGES_PER_BLOCK + i;
                  const pg = state.pages[p]!;
                  const kindLabel = t(`page.${pg.kind}` as StringKey);
                  const label =
                    pg.lpn === null
                      ? t('page.label', { p, state: kindLabel })
                      : t('page.labelLpn', { p, state: kindLabel, lpn: pg.lpn });
                  return (
                    <li
                      key={p}
                      title={label}
                      className={`flex h-8 flex-col items-center justify-center rounded border text-[0.65rem] leading-none ${KIND[pg.kind]} ${
                        state.focus === p ? 'outline outline-2 outline-accent' : ''
                      }`}
                    >
                      <span className="font-mono text-[0.55rem] text-muted">{p}</span>
                      <span className="font-mono font-semibold">
                        {pg.lpn === null ? '' : `L${pg.lpn}`}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ul>
        <p className="mb-0 mt-1 flex flex-wrap gap-x-3 text-[0.7rem] text-muted">
          {/* swatches drawn with the cells' own classes, not a solid glyph (Fix16 C11) */}
          {(['free', 'valid', 'invalid'] as const).map((k) => (
            <span key={k} className="inline-flex items-center gap-1">
              <span aria-hidden className={`inline-block h-2.5 w-3 rounded-sm border ${KIND[k]}`} />
              {t(`legend.${k}`)}
            </span>
          ))}
          <span>{t('legend.victim')}</span>
          <span>{t('legend.focus')}</span>
        </p>
      </div>
      <div className="rounded border border-border p-2">
        <p className="label mb-1">{t('map.title')}</p>
        <ol className="m-0 grid list-none grid-cols-6 gap-1 p-0 font-mono text-[0.7rem] sm:grid-cols-12">
          {Array.from({ length: LOGICAL }, (_, l) => (
            <li key={l} className="rounded bg-surface-2 px-1 py-0.5 text-center">
              <span className="text-muted">L{l}</span>
              <br />
              {state.map[l] === null ? t('map.none') : state.map[l]}
            </li>
          ))}
        </ol>
      </div>
      <MetricGrid>
        <Metric label={t('st.host')} value={state.stats.hostWrites} />
        <Metric label={t('st.programs')} value={state.stats.programs} />
        <Metric label={t('st.wa')} value={`${wa.toFixed(2)}×`} />
        <Metric label={t('st.erases')} value={state.stats.erases} />
        <Metric label={t('st.spread')} value={spread} />
      </MetricGrid>
    </div>
  );
}
