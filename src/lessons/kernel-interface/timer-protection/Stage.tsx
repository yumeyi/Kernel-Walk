import { procFill } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import { LIMITS, PROCS, timerStopped, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const rem = (i: number) =>
    !state.alive[i] && i !== 0
      ? state.remaining[i]! <= 0
        ? t('stat.done')
        : t('stat.dead')
      : state.remaining[i]!;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="flex flex-col gap-1">
        {/* narrow screens: label above, the 24 cells share the width (no clipped tail) */}
        <div className="flex flex-col gap-1 text-xs sm:flex-row sm:items-center sm:gap-2">
          <span className="shrink-0 font-semibold sm:w-24">{t('row.cpu')}</span>
          <div className="flex min-w-0 gap-px" aria-hidden="true">
            {Array.from({ length: LIMITS.maxTicks }, (_, k) => {
              const p = state.timeline[k];
              return (
                <span
                  key={k}
                  className={`h-6 min-w-0 flex-1 rounded-sm sm:w-4 sm:flex-none text-center text-[10px] leading-6 ${p === undefined ? 'border border-border' : ''}`}
                  style={p !== undefined ? { background: procFill(p) } : undefined}
                >
                  {p !== undefined ? PROCS[p] : ''}
                </span>
              );
            })}
          </div>
        </div>
        <p className={`m-0 text-xs ${state.os ? 'font-semibold text-err' : 'text-muted'}`}>
          {withColon(t('row.os'))}
          {state.os ? '●' : '○'}
        </p>
      </div>
      <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="rounded-lg border border-border px-3 py-1.5">
          <dt className="text-[11px] text-muted">{t('stat.counter')}</dt>
          <dd className="m-0 text-lg font-semibold tabular-nums">
            {state.counter === null ? (
              t('stat.counterNone')
            ) : timerStopped(state) ? (
              <>
                {t('stat.counterIdle')}
                <span className="block text-[11px] font-normal text-muted">
                  {t('stat.counterIdleWhy')}
                </span>
              </>
            ) : (
              state.counter
            )}
          </dd>
        </div>
        {PROCS.map((p, i) => (
          <div
            key={p}
            className="rounded-lg border-2 px-3 py-1.5"
            style={{ borderColor: procFill(i) }}
          >
            <dt className="text-[11px] text-muted">
              {i === 0 ? t('proc.A') : t(`stat.${p === 'B' ? 'b' : 'c'}` as StringKey)}
            </dt>
            <dd className="m-0 text-lg font-semibold tabular-nums">
              {i === 0 ? (state.alive[0] ? '∞' : t('stat.dead')) : rem(i)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
