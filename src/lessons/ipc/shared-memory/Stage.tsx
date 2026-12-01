import { procFill } from '@/components/procColor';
import { usePunctuation } from '@/i18n/I18nProvider';
import { capacity, isEmpty, isFull, items, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon, joinList } = usePunctuation();
  const full = isFull(state);
  const empty = isEmpty(state);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label={t('stage.buffer')}>
        {state.slots.map((v, i) => (
          <li key={i} className="flex flex-col items-center gap-0.5">
            <span className="h-4 text-[11px] font-semibold">
              {state.in === i && <span className="text-accent">▼ {t('ptr.in')}</span>}
            </span>
            <span
              className={`flex h-12 w-14 items-center justify-center rounded border-2 font-mono text-base font-semibold ${state.touched === i ? 'ring-2 ring-accent' : ''} ${v === null ? 'border-dashed border-border text-muted' : ''}`}
              style={
                v !== null
                  ? { borderColor: procFill(v - 1), background: 'rgb(var(--surface-2))' }
                  : undefined
              }
            >
              {v ?? '·'}
            </span>
            <span className="text-[10px] text-muted">[{i}]</span>
            <span className="h-4 text-[11px] font-semibold">
              {state.out === i && <span className="text-warn">▲ {t('ptr.out')}</span>}
            </span>
          </li>
        ))}
      </ul>
      <dl className="m-0 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.items')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">
            {items(state)} {full && <span className="text-xs text-warn">{t('full.flag')}</span>}
            {empty && <span className="text-xs text-muted">{t('empty.flag')}</span>}
          </dd>
        </div>
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.cap')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">
            {capacity(state.mode, state.size)}
          </dd>
        </div>
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.next')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">{state.next}</dd>
        </div>
      </dl>
      <p className="m-0 text-xs">
        <strong>{withColon(t('consumed.title'))}</strong>
        <span className={state.consumed.length ? 'font-mono' : undefined}>
          {joinList(state.consumed) || t('consumed.none')}
        </span>
      </p>
    </div>
  );
}
