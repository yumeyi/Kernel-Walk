import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useI18n } from '@/i18n/I18nProvider';
import { MEMORY, type Pid, type SegInput, type SegState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Table({ pid, input, state, t }: { pid: Pid; input: SegInput; state: SegState; t: T }) {
  const table = input[pid];
  const mine = state.access?.pid === pid && state.stage !== 'idle';
  return (
    <div className={`rounded border p-2 ${mine ? 'border-accent' : 'border-border'}`}>
      <p className="label mb-1 flex justify-between">
        <span>{t('st.title', { pid })}</span>
        <span className={`${mine && state.stage === 'range' ? 'font-semibold text-err' : ''}`}>
          {t('st.len')} = <span className="font-mono">{table.length}</span>
        </span>
      </p>
      {table.length === 0 ? (
        <p className="m-0 text-xs text-muted">{t('st.empty')}</p>
      ) : (
        <table className="w-full border-collapse text-xs" aria-label={t('st.title', { pid })}>
          <thead>
            <tr className="text-left text-muted">
              <th className="py-0.5 pr-2 font-medium">{t('st.seg')}</th>
              <th className="py-0.5 pr-2 font-medium">{t('st.base')}</th>
              <th className="py-0.5 font-medium">{t('st.limit')}</th>
            </tr>
          </thead>
          <tbody>
            {table.map((e, s) => {
              const on = mine && state.access?.seg === s;
              const bad = on && state.stage === 'limit';
              return (
                <tr
                  key={s}
                  aria-current={on ? 'true' : undefined}
                  className={`border-t border-border/60 ${
                    bad ? 'bg-err/15' : on ? 'bg-accent/15 font-semibold' : ''
                  }`}
                >
                  <td className="py-0.5 pr-2 font-mono">{s}</td>
                  <td className="py-0.5 pr-2 font-mono">{e.base}</td>
                  <td className="py-0.5 font-mono">{e.limit}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Strip({
  pid,
  input,
  state,
  prev,
  t,
}: {
  pid: Pid;
  input: SegInput;
  state: SegState;
  prev?: SegState;
  t: T;
}) {
  const mine = state.access?.pid === pid;
  // The physical address this strip marks, if any (outlined when it appears or moves).
  const mark = (x: SegState) => (x.access?.pid === pid ? x.physical : null);
  const { withColon, joinList } = useI18n();
  return (
    <div className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-xs text-muted">{t('mem.row', { pid })}</span>
      <div
        role="img"
        aria-label={t('mem.rowLabel', {
          pid,
          list: input[pid].length
            ? joinList(
                input[pid].map(
                  (e, s) => withColon(String(s)) + `${e.base}–${e.base + e.limit - 1}`,
                ),
              )
            : t('st.empty'),
        })}
        className={`relative h-6 flex-1 overflow-hidden rounded border border-border bg-surface-2 ${delta(changed(prev, state, mark))}`}
      >
        {input[pid].map((e, s) => {
          const on = mine && state.access?.seg === s && state.stage !== 'idle';
          return (
            <div
              key={s}
              title={withColon(String(s)) + `${e.base}–${e.base + e.limit - 1}`}
              className={`absolute inset-y-0 flex items-center justify-center overflow-hidden border text-[10px] ${
                on ? 'border-accent bg-accent/50 font-semibold' : 'border-accent bg-accent/20'
              }`}
              style={{
                left: `${(e.base / MEMORY) * 100}%`,
                width: `${Math.max(0.6, (e.limit / MEMORY) * 100)}%`,
              }}
            >
              {/* a one-digit segment number fits from about 2.5 % of the bar */}
              {(e.limit / MEMORY) * 100 >= 2.5 ? s : ''}
            </div>
          );
        })}
        {mine && state.physical !== null && (
          <div
            className="absolute inset-y-0 w-0.5 bg-ok"
            style={{ left: `${(state.physical / MEMORY) * 100}%` }}
          />
        )}
      </div>
    </div>
  );
}

export function Stage({
  input,
  state,
  prev,
  t,
}: {
  input: SegInput;
  state: SegState;
  prev?: SegState;
  t: T;
}) {
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Table pid="A" input={input} state={state} t={t} />
        <Table pid="B" input={input} state={state} t={t} />
      </div>
      <div>
        <p className="label mb-1">{t('mem.title', { max: MEMORY - 1 })}</p>
        <div className="flex flex-col gap-1">
          <Strip pid="A" input={input} state={state} prev={prev} t={t} />
          <Strip pid="B" input={input} state={state} prev={prev} t={t} />
        </div>
      </div>
      <div>
        <p className="label mb-1">{t('res.title')}</p>
        {state.results.length === 0 ? (
          <span className="text-xs text-muted">{t('res.none')}</span>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
            {state.results.map((r, i) => (
              <li
                key={i}
                className={`rounded px-1.5 py-0.5 ${r.outcome === 'ok' ? 'bg-ok/15' : 'bg-err/15'} ${delta(prev !== undefined && i >= prev.results.length)}`}
              >
                {t(`res.${r.outcome}` as StringKey, {
                  pid: r.access.pid,
                  s: r.access.seg,
                  d: r.access.offset,
                  pa: r.physical ?? 0,
                })}
              </li>
            ))}
          </ul>
        )}
      </div>
      <DeltaLegend />
    </div>
  );
}
