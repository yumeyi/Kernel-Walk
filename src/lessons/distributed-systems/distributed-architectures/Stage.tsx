import { NODES, TOTAL, type State } from './engine';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Params) => string;

/** Node cards and a service meter. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  const names = NODES[state.arch];
  const pct = Math.round((state.served * 100) / state.total);
  const unit = t(state.arch === 'p2p' ? 'unit.items' : 'unit.users');
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p className="m-0 text-muted">{t(`arch.${state.arch}.desc` as StringKey)}</p>
      <section
        aria-label={t('col.nodes')}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {names.map((n, i) => {
          const up = state.up[i]!;
          const role =
            state.arch === 'asym' ? (state.active === i ? 'node.active' : 'node.standby') : null;
          return (
            <div
              key={n}
              className={`rounded-lg border-2 px-3 py-2 ${up ? 'border-ok bg-ok/10' : 'border-err bg-err/10'} ${
                state.last?.node === i ? 'ring-2 ring-accent' : ''
              }`}
            >
              <p className="m-0 font-semibold">{n}</p>
              <p className={`m-0 text-xs ${up ? 'text-ok' : 'text-err'}`}>
                <span aria-hidden="true">{up ? '✓ ' : '✗ '}</span>
                {t(up ? 'node.up' : 'node.down')}
              </p>
              {role && up && <p className="m-0 text-xs text-muted">{t(role)}</p>}
              {state.arch === 'sym' && !up && !state.detected[i] && (
                <p className="m-0 text-[11px] text-warn">{t('node.undetected')}</p>
              )}
            </div>
          );
        })}
      </section>
      <div>
        <p className="m-0 text-xs font-semibold">
          {t('meter.label', { served: state.served, total: TOTAL[state.arch], unit, pct })}
        </p>
        <div
          className="mt-1 h-3 overflow-hidden rounded bg-surface-2"
          role="img"
          aria-label={`${pct} %`}
        >
          <div
            className={`h-full transition-[width] ${pct === 100 ? 'bg-ok' : pct === 0 ? 'bg-err' : 'bg-warn'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <p className={`m-0 text-xs ${state.spof.length ? 'text-err' : 'text-ok'}`}>
        {state.spof.length
          ? t(state.spof.length === 1 ? 'spof.single' : 'spof.some', {
              nodes: state.spof.map((i) => names[i] ?? ''),
            })
          : t('spof.none')}
      </p>
    </div>
  );
}
