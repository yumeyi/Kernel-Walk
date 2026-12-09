import { useI18n } from '@/i18n/I18nProvider';
import { procFill, procInk } from '@/components/procColor';
import { Metric, MetricGrid } from '@/components/Metric';
import { ORDERS, TOTAL_KB, blockKb, buddyMetrics, type BuddyState } from './buddy';
import { SLOTS, slabKind, slabMetrics, type SlabState } from './slab';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function BuddyStage({ state, t, ids }: { state: BuddyState; t: T; ids: string[] }) {
  const { joinList, withColon } = useI18n();
  const m = buddyMetrics(state);
  const inUse = state.segments.filter((x) => x.used);
  const pct = (kb: number) => `${(kb / TOTAL_KB) * 100}%`;
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.buddy')}>
      <div>
        <p className="label mb-1">{t('buddy.map')}</p>
        <div className="flex h-14 w-full overflow-hidden rounded border border-border">
          {state.segments.map((s) => {
            const size = blockKb(s.order);
            const idx = s.id ? Math.max(0, ids.indexOf(s.id)) : 0;
            const focus = state.focus?.addr === s.addr && state.focus.order === s.order;
            const label = s.used ? s.id! : t('buddy.free');
            return (
              <div
                key={`${s.addr}-${s.order}`}
                role="img"
                aria-label={t('buddy.blockLabel', { label, size, addr: s.addr })}
                title={t('buddy.blockLabel', { label, size, addr: s.addr })}
                className={`flex min-w-0 flex-col items-center justify-center overflow-hidden border-r border-bg text-[0.65rem] leading-tight transition-[width] duration-200 ${
                  s.used ? '' : 'bg-surface-2 text-muted'
                } ${focus ? 'outline outline-2 -outline-offset-2 outline-accent' : ''}`}
                style={{
                  width: pct(size),
                  ...(s.used ? { background: procFill(idx), color: procInk(idx) } : {}),
                }}
              >
                {size >= 16 ? (
                  <>
                    <span className="font-semibold">{label}</span>
                    <span className="font-mono">{size}</span>
                  </>
                ) : (
                  // a small block keeps its id where it fits (Fix16 L-U16-07)
                  s.used && <span className="max-w-full truncate font-semibold">{label}</span>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-0.5 flex justify-between font-mono text-[0.65rem] text-muted">
          <span>0</span>
          <span>{TOTAL_KB} KB</span>
        </div>
        {/* every block in words too: small ones are too narrow for text, and touch has no hover */}
        {inUse.length > 0 && (
          <p className="m-0 mt-1 text-xs text-muted">
            {withColon(t('buddy.inUse'))}
            {joinList(
              inUse.map((x) =>
                t('buddy.inUseItem', { id: x.id!, size: blockKb(x.order), addr: x.addr }),
              ),
            )}
          </p>
        )}
      </div>
      <div>
        <p className="label mb-1">{t('buddy.freeLists')}</p>
        <table className="w-full border-collapse text-xs" aria-label={t('buddy.freeLists')}>
          <tbody>
            {Array.from({ length: ORDERS }, (_, i) => ORDERS - 1 - i).map((o) => (
              <tr key={o} className="border-t border-border/60">
                <th scope="row" className="w-20 py-0.5 pr-2 text-left font-mono font-medium">
                  {t('unit.kb', { n: blockKb(o) })}
                </th>
                <td className="py-0.5 font-mono">
                  {state.free[o]!.length ? (
                    state.free[o]!.map((a) => (
                      <span
                        key={a}
                        className={`mr-1 inline-block rounded px-1.5 ${
                          state.focus?.addr === a && state.focus.order === o
                            ? 'bg-accent/25'
                            : 'bg-surface-2'
                        }`}
                      >
                        {a}
                      </span>
                    ))
                  ) : (
                    <span className="text-muted">{t('buddy.listEmpty')}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <MetricGrid>
        <Metric label={t('buddy.used')} value={`${m.usedKb} / ${TOTAL_KB} KB`} />
        <Metric label={t('buddy.internal')} value={`${m.internalKb} KB`} />
        <Metric label={t('buddy.largest')} value={`${m.largestFreeKb} KB`} />
        <Metric label={t('buddy.external')} value={`${Math.round(m.externalFrag * 100)}%`} />
        <Metric label={t('buddy.splits')} value={`${state.stats.splits} / ${state.stats.merges}`} />
        <Metric label={t('buddy.requested')} value={`${m.reqKb} KB`} />
      </MetricGrid>
    </div>
  );
}

const KIND_CLASS = {
  full: 'bg-accent/20 text-text',
  partial: 'bg-warn/25 text-text',
  empty: 'bg-surface-2 text-muted',
} as const;

export function SlabStage({ state, t }: { state: SlabState; t: T }) {
  const m = slabMetrics(state);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.slab')}>
      {state.slabs.length === 0 ? (
        <p className="m-0 rounded border border-border p-3 text-sm text-muted">{t('slab.none')}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
          {state.slabs.map((s, i) => {
            const kind = slabKind(s);
            const on = state.focus?.slab === i;
            return (
              <li
                key={s.no}
                className={`rounded border p-2 ${on ? 'border-accent' : 'border-border'}`}
              >
                <p className="m-0 mb-1 flex items-center justify-between text-xs">
                  <span className="font-semibold">{t('slab.slab', { n: s.no })}</span>
                  <span className={`rounded px-1.5 ${KIND_CLASS[kind]}`}>
                    {t(`slab.kind.${kind}` as StringKey)}
                  </span>
                </p>
                <ol
                  className="m-0 grid list-none gap-1 p-0"
                  style={{ gridTemplateColumns: `repeat(${SLOTS}, minmax(0, 1fr))` }}
                >
                  {s.slots.map((o, k) => (
                    <li
                      key={k}
                      className={`flex h-9 items-center justify-center rounded border text-xs transition-colors duration-200 ${
                        o === null
                          ? 'border-dashed border-border text-muted'
                          : 'border-border bg-accent/15 font-mono font-semibold'
                      } ${on && state.focus?.slot === k ? 'outline outline-2 outline-accent' : ''}`}
                    >
                      {o ?? t('slab.freeSlot')}
                    </li>
                  ))}
                </ol>
              </li>
            );
          })}
        </ul>
      )}
      <MetricGrid>
        <Metric label={t('slab.objects')} value={`${m.objects} / ${m.capacity}`} />
        <Metric label={t('slab.util')} value={`${Math.round(m.utilization * 100)}%`} />
        <Metric label={t('slab.counts')} value={`${m.full} / ${m.partial} / ${m.empty}`} />
        <Metric label={t('slab.grows')} value={`${state.stats.grows} / ${state.stats.reaps}`} />
      </MetricGrid>
    </div>
  );
}
