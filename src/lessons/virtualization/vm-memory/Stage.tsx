import { CONFIG_MB, HOST_MB, guestSwapOf, residentOf, summarize, type State } from './engine';
import { procFill } from '@/components/procColor';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Host memory bar and one card per VM. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  const m = summarize(state);
  const pct = (mb: number) => `${Math.min(100, (mb / HOST_MB) * 100)}%`;
  // what sits in RAM; anything beyond it is the host's swap, shown on its own line below
  const inRam = Math.min(m.hostUsed, HOST_MB);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <section aria-label={t('col.host')} className="flex flex-col gap-1.5">
        <h3 className="label m-0">{t('col.host')}</h3>
        <div
          className="flex h-5 overflow-hidden rounded bg-surface-2"
          role="img"
          aria-label={t('host.label', { used: inRam, total: HOST_MB })}
        >
          {state.vms.map((v, i) => {
            // With KSM, identical pages are stored once: scale each VM's share so the bar adds up
            // to what the host really uses.
            const resident = state.vms.reduce((sum, x) => sum + residentOf(x), 0);
            const k = resident > 0 ? m.hostUsed / resident : 1;
            const r = residentOf(v) * k;
            return r > 0 ? (
              <div
                key={i}
                style={{ width: pct(r), backgroundColor: procFill(i) }}
                title={t('vm.title', { n: i + 1 })}
              />
            ) : null;
          })}
        </div>
        <p className="m-0 text-xs">{t('host.label', { used: inRam, total: HOST_MB })}</p>
        <p className="m-0 text-xs text-muted">
          {t('host.promised', { promised: m.committed, ratio: Math.round(m.overcommit * 100) })}
          {state.ksm && ` · ${t('host.saved', { saved: m.saved })}`}
        </p>
        <p className={`m-0 text-xs ${m.hostSwap > 0 ? 'font-semibold text-err' : 'text-ok'}`}>
          {m.hostSwap > 0 ? t('host.swap', { swap: m.hostSwap }) : t('host.ok')}
        </p>
      </section>
      <section aria-label={t('col.vms')} className="grid gap-2 sm:grid-cols-2">
        {state.vms.map((v, i) => {
          const gs = guestSwapOf(v);
          return (
            <div
              key={i}
              className={`rounded-lg border-2 bg-surface px-3 py-2 ${state.focus === i ? 'border-accent' : 'border-border'}`}
              style={{ borderLeftColor: procFill(i), borderLeftWidth: 6 }}
            >
              <p className="m-0 text-xs font-semibold">
                {t('vm.title', { n: i + 1 })}
                {!v.running && (
                  <span className="ml-2 font-normal text-muted">{t('vm.stopped')}</span>
                )}
              </p>
              {v.running && (
                <>
                  <div className="mt-1 h-2 overflow-hidden rounded bg-surface-2" aria-hidden="true">
                    <div
                      className="h-full"
                      style={{
                        width: `${(residentOf(v) / CONFIG_MB) * 100}%`,
                        backgroundColor: procFill(i),
                      }}
                    />
                  </div>
                  <p className="m-0 mt-1 text-[11px] text-muted">
                    {t('vm.detail', {
                      demand: v.demand,
                      touched: residentOf(v),
                      balloon: v.balloon,
                    })}
                  </p>
                  {gs > 0 && (
                    <p className="m-0 text-xs font-semibold text-warn">
                      {t('vm.gswap', { n: gs })}
                    </p>
                  )}
                </>
              )}
            </div>
          );
        })}
      </section>
    </div>
  );
}
