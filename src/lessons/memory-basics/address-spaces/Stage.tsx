import { procFill, procInk } from '@/components/procColor';
import { Metric, MetricGrid } from '@/components/Metric';
import { MEM, OS_END, Q_START, type MmuState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const pct = (v: number) => `${(v / MEM) * 100}%`;

export function Stage({ state, t }: { state: MmuState; t: T }) {
  const end = state.base + state.limit;
  const close = (Math.min(end, MEM) - state.base) / MEM < 0.08;
  // a tiny region near Q: one "base–end" label ending left of the fixed MEM label, so neither
  // pushes into it (Fix16 L-U13-03)
  const joined = close && end > MEM - 120;
  const trap = state.stage === 'trap';
  const cell = (label: string, value: string, tone = '') => (
    <div className={`min-w-0 flex-1 rounded border border-border px-2 py-1.5 ${tone}`}>
      <p className="m-0 text-[0.65rem] leading-tight text-muted">{label}</p>
      <p className="m-0 font-mono text-base font-semibold tabular-nums">{value}</p>
    </div>
  );
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div>
        <p className="label mb-1">{t('dp.title')}</p>
        <div className="flex flex-wrap gap-2">
          {cell(t('dp.logical'), state.logical === null ? t('dp.none') : String(state.logical))}
          {cell(
            t('dp.limit'),
            String(state.limit),
            state.stage === 'compare' ? 'bg-accent/10' : '',
          )}
          {cell(
            t('dp.base'),
            String(state.base),
            state.stage === 'ok' || state.stage === 'move' ? 'bg-accent/10' : '',
          )}
          {cell(
            t('dp.physical'),
            trap ? t('dp.trap') : state.physical === null ? t('dp.none') : String(state.physical),
            trap
              ? 'border-err bg-err/15 text-err'
              : state.physical !== null
                ? 'border-ok bg-ok/15'
                : '',
          )}
        </div>
      </div>
      <div>
        <div className="relative h-12 w-full overflow-hidden rounded border border-border bg-surface-2">
          <div
            className="absolute inset-y-0 flex items-center justify-center bg-muted/30 text-xs font-semibold"
            style={{ left: 0, width: pct(OS_END) }}
          >
            {t('mem.os')}
          </div>
          <div
            className="absolute inset-y-0 flex items-center justify-center overflow-hidden text-xs font-semibold transition-[left,width] duration-300"
            style={{
              left: pct(state.base),
              width: pct(state.limit),
              background: procFill(0),
              color: procInk(0),
            }}
          >
            {/* too narrow for its letter: leave it out rather than draw it over OS or Q */}
            {state.limit >= 30 && t('mem.p')}
          </div>
          <div
            className="absolute inset-y-0 flex items-center justify-center text-xs font-semibold"
            style={{
              left: pct(Q_START),
              width: pct(MEM - Q_START),
              background: procFill(2),
              color: procInk(2),
            }}
          >
            {t('mem.q')}
          </div>
          {state.physical !== null && (
            <div
              className="absolute inset-y-0 w-0.5 bg-ok outline outline-2 outline-ok"
              style={{ left: pct(state.physical) }}
            />
          )}
          {trap && state.attempted !== null && (
            <div
              aria-hidden="true"
              className="absolute inset-y-0 border-l-2 border-dashed border-err"
              style={{ left: pct(Math.min(state.attempted, MEM - 1)) }}
            />
          )}
        </div>
        {trap && state.attempted !== null && (
          <p className="m-0 mt-1 text-xs text-err">
            {t(state.attempted < MEM ? 'mem.attempted' : 'mem.attemptedOut', {
              p: state.attempted,
            })}
          </p>
        )}
        <div className="relative mt-0.5 h-4 font-mono text-[0.65rem] text-muted">
          <span className="absolute left-0">0</span>
          {joined ? (
            <span
              className="absolute -translate-x-full whitespace-nowrap"
              style={{ left: pct(Math.min(end, MEM - 100)) }}
            >
              {`${state.base}–${end}`}
            </span>
          ) : (
            <>
              {/* a tiny region: push the two labels apart so they do not overlap */}
              <span
                className={`absolute ${close ? '-translate-x-full pr-1' : '-translate-x-1/2'}`}
                style={{ left: pct(state.base) }}
              >
                {state.base}
              </span>
              <span
                className={`absolute ${close ? 'pl-1' : '-translate-x-1/2'}`}
                style={{ left: pct(Math.min(end, MEM)) }}
              >
                {end}
              </span>
            </>
          )}
          <span className="absolute right-0">{MEM}</span>
        </div>
      </div>
      <MetricGrid>
        <Metric label={t('st.ok')} value={state.ok} />
        <Metric label={t('st.traps')} value={state.traps} />
        <Metric label={t('st.moves')} value={state.moves} />
      </MetricGrid>
    </div>
  );
}
