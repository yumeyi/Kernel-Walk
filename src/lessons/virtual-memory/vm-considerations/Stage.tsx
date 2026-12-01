import { useI18n } from '@/i18n/I18nProvider';
import { Metric, MetricGrid } from '@/components/Metric';
import type { ArrayState } from './array';
import { FRAME_COUNT, type PinState } from './pin';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function ArrayStage({ state, t }: { state: ArrayState; t: T }) {
  const { joinList } = useI18n();
  const pages = Math.min(state.totalPages, 256);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('arr.diagram')}>
      <div>
        <p className="label mb-1">{t('arr.stage')}</p>
        <ol
          className="m-0 grid list-none gap-0.5 p-0"
          style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(1.6rem, 1fr))' }}
        >
          {Array.from({ length: pages }, (_, p) => {
            const res = state.resident.includes(p);
            const cur = state.page === p;
            const victim = state.victim === p;
            return (
              <li
                key={p}
                title={t('arr.pageLabel', {
                  p,
                  state: t(
                    cur
                      ? 'arr.state.current'
                      : victim
                        ? 'arr.state.victim'
                        : res
                          ? 'arr.state.resident'
                          : 'arr.state.out',
                  ),
                })}
                aria-label={t('arr.pageLabel', {
                  p,
                  state: t(
                    cur
                      ? 'arr.state.current'
                      : victim
                        ? 'arr.state.victim'
                        : res
                          ? 'arr.state.resident'
                          : 'arr.state.out',
                  ),
                })}
                className={`flex h-6 items-center justify-center rounded border font-mono text-[0.6rem] transition-colors duration-200 ${
                  cur
                    ? 'border-accent bg-accent/40 font-bold'
                    : victim
                      ? 'border-warn bg-warn/25'
                      : res
                        ? 'border-ok bg-ok/20'
                        : 'border-border text-muted'
                }`}
              >
                {p}
              </li>
            );
          })}
        </ol>
      </div>
      <MetricGrid>
        <Metric
          label={t('arr.elem')}
          value={state.at ? `[${state.at.i}][${state.at.j}] → ${state.page}` : '—'}
        />
        <Metric label={t('arr.faults')} value={state.faults} />
        <Metric
          label={t('arr.resident')}
          value={
            state.resident.length ? (
              <span className="text-base tabular-nums">{joinList(state.resident)}</span>
            ) : (
              <span className="text-base">{t('arr.none')}</span>
            )
          }
        />
      </MetricGrid>
    </div>
  );
}

export function PinStage({ state, t }: { state: PinState; t: T }) {
  const runningLabel =
    state.running === 'A'
      ? t('pin.running.A')
      : state.running === 'C'
        ? t('pin.running.C')
        : t('pin.running.none');
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('pin.diagram')}>
      <ol className="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
        {Array.from({ length: FRAME_COUNT }, (_, i) => {
          const f = state.frames[i]!;
          const bad = state.corrupted && f.page.includes('✗');
          return (
            <li
              key={i}
              className={`rounded border p-2 text-sm ${
                bad
                  ? 'border-err bg-err/15'
                  : state.focus === i
                    ? 'border-accent bg-accent/10'
                    : 'border-border'
              }`}
            >
              <p className="m-0 mb-1 font-mono text-xs text-muted">#{i}</p>
              <p className="m-0 font-mono text-lg font-semibold">{f.page}</p>
              <p className="m-0 text-xs text-muted">{t('pin.lastUse', { n: f.last })}</p>
              <p className="m-0 mt-1 flex flex-wrap gap-1 text-xs">
                {f.pinned && <span className="rounded bg-warn/25 px-1.5">{t('pin.pinned')}</span>}
                {state.dma === i && (
                  <span className="rounded bg-accent/25 px-1.5">{t('pin.dmaTarget')}</span>
                )}
                {bad && (
                  <span className="rounded bg-err/25 px-1.5 font-semibold">{t('pin.corrupt')}</span>
                )}
              </p>
            </li>
          );
        })}
      </ol>
      <MetricGrid>
        <Metric
          label={t('pin.running')}
          value={<span className="text-base">{runningLabel}</span>}
        />
      </MetricGrid>
    </div>
  );
}
