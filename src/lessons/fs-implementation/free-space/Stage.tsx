import { useI18n } from '@/i18n/I18nProvider';
import { DISK_BLOCKS, LIMITS, freeList, groups, runs, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const taken = new Set(state.taken);
  const free = freeList(state.used);
  // blocks allocated during this run are set to 1 as well
  const bits = Array.from({ length: DISK_BLOCKS }, (_, i) =>
    state.used[i] || state.taken.includes(i) ? '1' : '0',
  );
  const bytes = Array.from({ length: DISK_BLOCKS / LIMITS.byteBits }, (_, b) =>
    bits.slice(b * 8, b * 8 + 8).join(''),
  );
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('disk.title')}</p>
        <ul
          className="m-0 grid list-none grid-cols-[repeat(16,minmax(0,1fr))] gap-[3px] p-0"
          aria-hidden="true"
        >
          {Array.from({ length: DISK_BLOCKS }, (_, i) => (
            <li
              key={i}
              title={String(i)}
              className={`flex h-6 items-center justify-center rounded-sm border text-[9px] ${
                taken.has(i)
                  ? 'border-accent bg-accent text-white dark:text-bg'
                  : state.used[i]
                    ? 'border-border bg-muted/40'
                    : 'border-border bg-surface-2'
              }`}
            >
              {i}
            </li>
          ))}
        </ul>
        <p className="m-0 mt-1 flex flex-wrap gap-x-4 text-xs text-muted">
          <span>▇ {t('disk.used')}</span>
          <span>▢ {t('disk.free')}</span>
          <span className="text-accent">■ {t('disk.taken')}</span>
        </p>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t(`rep.${state.method}` as StringKey)}</p>
        {state.method === 'bitvector' && (
          <p className="m-0 flex flex-wrap gap-x-2 font-mono text-xs">
            {bytes.map((b, i) => (
              <span key={i} className={state.focus === i ? 'rounded bg-accent/25 px-0.5' : ''}>
                {b}
              </span>
            ))}
          </p>
        )}
        {state.method === 'linked' && (
          <p className="m-0 flex flex-wrap items-center gap-1 font-mono text-xs">
            {free.map((b) => (
              <span
                key={b}
                // struck through once taken, so the final step keeps them crossed out
                className={`rounded px-1 ${taken.has(b) ? 'bg-accent/25 line-through' : 'bg-surface-2'}`}
              >
                {b}
              </span>
            ))}
          </p>
        )}
        {state.method === 'grouping' && (
          <ul className="m-0 flex list-none flex-col gap-0.5 p-0 font-mono text-xs">
            {groups(state.used).map((g, i, all) => (
              <li
                key={i}
                className={`rounded px-1 ${state.focus !== null && i <= state.focus ? 'bg-accent/25' : ''}`}
              >
                {/* the group's first block lists its other blocks, then points to the next group */}
                {/* i18n-ok: data-structure notation */}[{g[0]}] → {g.slice(1).join(', ') || '—'} ·
                next [{all[i + 1]?.[0] ?? '—'}]
              </li>
            ))}
          </ul>
        )}
        {state.method === 'counting' && (
          <p className="m-0 flex flex-wrap gap-1 font-mono text-xs">
            {runs(state.used).map((r, i) => (
              <span
                key={i}
                className={`rounded px-1 ${state.focus !== null && i <= state.focus ? 'bg-accent/25' : 'bg-surface-2'}`}
              >
                ({r.start}, {r.len})
              </span>
            ))}
          </p>
        )}
      </div>
      <p className="m-0 text-xs">
        <strong>{withColon(t('stat.cost'))}</strong>
        <span className="font-mono">{state.cost}</span> {t(`unit.${state.method}` as StringKey)}
      </p>
    </div>
  );
}
