import { delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill, procInk } from '@/components/procColor';
import { PIDS, type Ref, type TlbState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function RefStrip({
  refs,
  history,
  current,
  t,
}: {
  t: T;
  refs: readonly Ref[];
  history: readonly ('hit' | 'miss')[];
  current: number;
}) {
  return (
    <ol className="m-0 flex list-none flex-wrap gap-1 p-0">
      {refs.map((r, i) => {
        const done = i <= current;
        const outcome = history[i];
        return (
          <li
            key={i}
            className={`rounded px-1.5 py-0.5 font-mono text-xs ${
              !done
                ? 'bg-surface-2 text-muted'
                : outcome === 'hit'
                  ? 'bg-ok/20 text-ok'
                  : 'bg-err/15 text-err'
            } ${i === current ? 'outline outline-2 outline-accent' : ''}`}
          >
            {PIDS[r.pid]}
            {r.page}
            {done && outcome && (
              <>
                <span aria-hidden="true"> {outcome === 'hit' ? '✓' : '✗'}</span>
                <span className="sr-only"> {t(`ref.${outcome}` as StringKey)}</span>
              </>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function TlbTable({
  state,
  prev,
  asid = true,
  t,
}: {
  state: TlbState;
  prev?: TlbState;
  /** Without ASIDs the entry has no tag: the column only shows which process loaded it. */
  asid?: boolean;
  t: T;
}) {
  return (
    <div className="flex flex-col gap-2">
      <table className="w-full max-w-md border-collapse text-sm">
        <caption className="mb-1 text-left text-xs font-semibold text-muted">
          {t('tlb.title')}
        </caption>
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1 pr-2 font-medium">{t('tlb.slot')}</th>
            <th className="py-1 pr-2 font-medium">{t(asid ? 'tlb.asid' : 'tlb.loadedBy')}</th>
            <th className="py-1 pr-2 font-medium">{t('tlb.page')}</th>
            <th className="py-1 font-medium">{t('tlb.frame')}</th>
          </tr>
        </thead>
        <tbody>
          {state.entries.map((e, i) => {
            const on = state.slot === i && state.outcome !== 'flush';
            const pe = prev?.entries[i];
            const ch =
              prev !== undefined &&
              (pe?.pid !== e?.pid || pe?.page !== e?.page || pe?.frame !== e?.frame);
            return (
              <tr
                key={i}
                className={`border-t border-border/60 ${
                  on
                    ? state.outcome === 'hit'
                      ? 'bg-ok/20 font-semibold'
                      : 'bg-err/15 font-semibold'
                    : ''
                } ${delta(ch)}`}
              >
                <td className="py-1 pr-2 font-mono">{i}</td>
                {e ? (
                  <>
                    <td className="py-1 pr-2">
                      <span
                        className="rounded px-1.5 font-mono text-xs"
                        style={{ background: procFill(e.pid), color: procInk(e.pid) }}
                      >
                        {PIDS[e.pid]}
                      </span>
                    </td>
                    <td className="py-1 pr-2 font-mono">{e.page}</td>
                    <td className="py-1 font-mono">{e.frame}</td>
                  </>
                ) : (
                  <td colSpan={3} className="py-1 text-xs text-muted">
                    {t('tlb.empty')}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      <DeltaLegend />
    </div>
  );
}
