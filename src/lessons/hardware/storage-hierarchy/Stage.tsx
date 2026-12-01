import { amat, memVer, workload, type Slot, type State, type WorkloadId } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function latestVer(s: State, block: string): number {
  let max = memVer(s, block);
  for (const sl of s.l1) if (sl.block === block) max = Math.max(max, sl.ver);
  for (const sl of s.l2) if (sl.block === block) max = Math.max(max, sl.ver);
  return max;
}

function Level({
  title,
  slots,
  cap,
  state,
  t,
}: {
  title: string;
  slots: Slot[];
  cap: number;
  state: State;
  t: T;
}) {
  return (
    <div className="rounded-lg bg-surface px-3 py-2">
      <p className="label m-0 mb-1">{title}</p>
      <ul className="m-0 flex list-none gap-1.5 p-0">
        {Array.from({ length: cap }, (_, i) => {
          const s = slots[i];
          return (
            <li
              key={i}
              className={`flex h-12 w-16 flex-col items-center justify-center rounded border-2 text-xs ${
                !s
                  ? 'border-dashed border-border text-muted'
                  : s.dirty
                    ? 'border-warn bg-warn/10'
                    : 'border-accent bg-accent/10'
              } ${s && state.current === s.block ? 'ring-2 ring-accent' : ''}`}
            >
              {s ? (
                <>
                  <span className="font-mono font-semibold">
                    {s.block} v{s.ver}
                  </span>
                  <span className="text-[11px] text-muted">
                    {s.dirty ? t('cache.dirty') : s.ver < latestVer(state, s.block) ? '≠' : ''}
                  </span>
                </>
              ) : (
                '·'
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Stage({ state, workloadId, t }: { state: State; workloadId: WorkloadId; t: T }) {
  const accesses = workload(workloadId);
  const blocks = [...new Set(accesses.map((a) => a.block))].sort();
  return (
    <div className="flex flex-col gap-3 text-sm">
      <dl className="m-0 grid grid-cols-4 gap-2">
        {(
          [
            ['stat.l1', state.hits.l1],
            ['stat.l2', state.hits.l2],
            ['stat.mem', state.hits.mem],
            ['stat.amat', amat(state).toFixed(1)],
          ] as [StringKey, string | number][]
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border px-2 py-1.5">
            <dt className="text-[11px] text-muted">{t(k)}</dt>
            <dd className="m-0 text-lg font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <Level title={t('cache.l1')} slots={state.l1} cap={2} state={state} t={t} />
      <Level title={t('cache.l2')} slots={state.l2} cap={4} state={state} t={t} />
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('cache.mem')}</p>
        <p className="m-0 flex flex-wrap gap-1.5 font-mono text-xs">
          {blocks.map((b) => (
            <span key={b} className="rounded bg-surface-2 px-1.5 py-0.5">
              {b} v{memVer(state, b)}
              {memVer(state, b) < latestVer(state, b) ? ' ≠' : ''}
            </span>
          ))}
        </p>
      </div>
      <div className="rounded-lg bg-surface px-3 py-2">
        <p className="label m-0 mb-1">{t('access.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-1 p-0 font-mono text-[11px]">
          {accesses.map((a, i) => (
            <li
              key={i}
              className={`rounded px-1 ${i === state.at ? 'bg-accent text-white dark:text-bg' : i < state.at ? 'bg-surface-2 text-muted' : 'border border-border'}`}
            >
              {a.op === 'w' ? 'W' : 'R'}
              {a.block}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
