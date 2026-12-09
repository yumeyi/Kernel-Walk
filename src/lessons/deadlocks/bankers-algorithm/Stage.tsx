import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { RESOURCE_NAMES, type BankerState, type Verdict } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Matrix({
  caption,
  rows,
  m,
  state,
  t,
  highlightRow,
  prevRows,
  showRequester,
}: {
  caption: string;
  rows: readonly (readonly number[])[];
  m: number;
  state: BankerState;
  t: T;
  highlightRow?: boolean;
  /** The same matrix on the previous step: cells that differ get the delta outline. */
  prevRows?: readonly (readonly number[])[];
  /** Tag the row of the process whose request is being tested. */
  showRequester?: boolean;
}) {
  return (
    <table className="border-collapse text-center text-xs">
      <caption className="mb-1 text-left text-xs font-semibold text-muted">{caption}</caption>
      <thead>
        <tr className="text-muted">
          <th scope="col" className="pr-2 text-left font-medium">
            <span className="sr-only">{t('mx.proc')}</span>
          </th>
          {Array.from({ length: m }, (_, j) => (
            <th key={j} scope="col" className="w-7 font-medium">
              {RESOURCE_NAMES[j]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, i) => {
          const finished = state.finish[i];
          const cand = highlightRow && state.candidate === i;
          return (
            <tr
              key={i}
              className={`${cand ? (state.candidateOk ? 'bg-ok/15' : 'bg-err/10') : ''} ${
                finished ? 'text-muted' : ''
              }`}
            >
              <th scope="row" className="whitespace-nowrap pr-2 text-left font-mono font-medium">
                P{i}
                {finished ? ' ✓' : ''}
                {showRequester && state.requester === i && (
                  <span className="ml-1 rounded bg-accent/15 px-1 font-sans text-[10px] text-accent">
                    {t('mx.requester')}
                  </span>
                )}
              </th>
              {row.map((v, j) => (
                <td
                  key={j}
                  className={`font-mono tabular-nums ${delta(prevRows !== undefined && prevRows[i]?.[j] !== v)}`}
                >
                  {v}
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const VERDICT_STYLE: Record<string, string> = {
  safe: 'border-ok/50 bg-ok/10 text-ok',
  granted: 'border-ok/50 bg-ok/10 text-ok',
  unsafe: 'border-err/50 bg-err/10 text-err',
  'denied-unsafe': 'border-err/50 bg-err/10 text-err',
  'denied-exceeds': 'border-err/50 bg-err/10 text-err',
  'denied-unavailable': 'border-warn/60 bg-warn/10 text-warn',
};

export function Stage({ state, prev, t }: { state: BankerState; prev?: BankerState; t: T }) {
  const m = state.available.length;
  const max = state.allocation.map((row, i) => row.map((a, j) => a + state.need[i]![j]!));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Matrix
          caption={t('mx.alloc')}
          rows={state.allocation}
          m={m}
          state={state}
          t={t}
          prevRows={prev?.allocation}
          showRequester
        />
        <Matrix caption={t('mx.max')} rows={max} m={m} state={state} t={t} />
        <Matrix
          caption={t('mx.need')}
          rows={state.need}
          m={m}
          state={state}
          t={t}
          highlightRow
          prevRows={prev?.need}
          showRequester
        />
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <p className="m-0">
          <span className="text-xs font-semibold text-muted">{t('mx.avail')}</span>{' '}
          <span
            className={`font-mono font-semibold ${delta(changed(prev, state, (s) => s.available.join(',')))}`}
          >
            {/* i18n-ok: resource vector */}({state.available.join(', ')})
          </span>
        </p>
        <p className="m-0">
          <span className="text-xs font-semibold text-muted">{t('mx.work')}</span>{' '}
          <span
            className={`font-mono font-semibold ${delta(changed(prev, state, (s) => String(s.work)))}`}
          >
            {/* i18n-ok: resource vector */}
            {state.work ? `(${state.work.join(', ')})` : '—'}
          </span>
        </p>
      </div>
      <div>
        <p className="label mb-1">{t(orderTitle(state.verdict))}</p>
        {state.order.length === 0 ? (
          <span className="text-xs text-muted">{t(orderNone(state.verdict))}</span>
        ) : (
          <ol className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
            {state.order.map((i, k) => (
              <li
                key={k}
                className={`rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs ${delta(prev !== undefined && k >= prev.order.length)}`}
              >
                P{i}
              </li>
            ))}
          </ol>
        )}
      </div>
      {state.verdict && (
        <p
          className={`m-0 rounded-lg border px-3 py-2 text-sm font-semibold ${VERDICT_STYLE[state.verdict]} ${delta(changed(prev, state, (s) => s.verdict))}`}
        >
          {t(`verdict.${state.verdict}` as StringKey)}
        </p>
      )}
      <DeltaLegend />
    </div>
  );
}

/* At a verdict nothing is "so far" or "yet" any more (L-U12-04). */
function orderTitle(v: Verdict | null): StringKey {
  if (v === 'unsafe' || v === 'denied-unsafe') return 'order.titleStuck';
  return v === null ? 'order.title' : 'order.titleFinal';
}
function orderNone(v: Verdict | null): StringKey {
  if (v === 'unsafe' || v === 'denied-unsafe') return 'order.noneStuck';
  if (v === 'denied-exceeds' || v === 'denied-unavailable') return 'order.notRun';
  return 'order.none';
}
