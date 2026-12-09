import { useI18n } from '@/i18n/I18nProvider';
import { RESOURCE_NAMES, type DetState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Matrix({
  caption,
  rows,
  m,
  state,
  t,
  highlightRow,
}: {
  caption: string;
  rows: readonly (readonly number[])[];
  m: number;
  state: DetState;
  t: T;
  highlightRow?: boolean;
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
          const cand = highlightRow && state.candidate === i;
          const dead = state.verdict === 'deadlock' && state.deadlocked.includes(i);
          const gone = state.aborted.includes(i);
          return (
            <tr
              key={i}
              className={`${cand ? (state.candidateOk ? 'bg-ok/15' : 'bg-err/10') : ''} ${
                dead ? 'bg-err/10' : ''
              } ${state.finish[i] || gone ? 'text-muted' : ''}`}
            >
              <th scope="row" className="pr-2 text-left font-mono font-medium">
                P{i}
                {gone ? ' ✗' : state.finish[i] ? ' ✓' : ''}
              </th>
              {row.map((v, j) => (
                <td key={j} className="font-mono tabular-nums">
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
  free: 'border-ok/50 bg-ok/10 text-ok',
  recovered: 'border-ok/50 bg-ok/10 text-ok',
  deadlock: 'border-err/50 bg-err/10 text-err',
};

export function Stage({ state, t }: { state: DetState; t: T }) {
  const m = state.available.length;
  const { joinList, withColon } = useI18n();
  const list = (xs: number[]) => joinList(xs.map((i) => `P${i}`));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        <Matrix caption={t('mx.alloc')} rows={state.allocation} m={m} state={state} t={t} />
        <Matrix
          caption={t('mx.request')}
          rows={state.request}
          m={m}
          state={state}
          t={t}
          highlightRow
        />
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
        <p className="m-0">
          <span className="text-xs font-semibold text-muted">{t('mx.avail')}</span>{' '}
          {/* i18n-ok: resource vector */}
          <span className="font-mono font-semibold">({state.available.join(', ')})</span>
        </p>
        <p className="m-0">
          <span className="text-xs font-semibold text-muted">{t('mx.work')}</span>{' '}
          <span className="font-mono font-semibold">
            {/* i18n-ok: resource vector */}
            {state.work ? `(${state.work.join(', ')})` : '—'}
          </span>
        </p>
      </div>
      <div>
        <p className="label mb-1">{t('order.title')}</p>
        {state.order.length === 0 ? (
          <span className="text-xs text-muted">
            {/* at the verdict nobody will finish later: not "none yet" (L-U12-04) */}
            {t(state.verdict !== null ? 'order.noneFinal' : 'order.none')}
          </span>
        ) : (
          <ol className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
            {state.order.map((i, k) => (
              <li key={k} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">
                P{i}
              </li>
            ))}
          </ol>
        )}
      </div>
      {state.aborted.length > 0 && (
        <p className="m-0 text-sm">
          <span className="text-xs font-semibold text-muted">{t('aborted.title')}</span>{' '}
          <span className="font-semibold">{list(state.aborted)}</span>
        </p>
      )}
      {state.verdict && (
        <p
          className={`m-0 rounded-lg border px-3 py-2 text-sm font-semibold ${VERDICT_STYLE[state.verdict]}`}
        >
          {state.verdict === 'deadlock' && state.deadlocked.length > 0
            ? withColon(t('verdict.deadlock')) + list(state.deadlocked)
            : t(`verdict.${state.verdict}` as StringKey)}
        </p>
      )}
    </div>
  );
}
