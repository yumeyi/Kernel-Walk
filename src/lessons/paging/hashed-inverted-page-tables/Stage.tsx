import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import {
  hashKey,
  hex,
  hashVpn,
  tableEntries,
  type HashState,
  type Machine,
  type Mode,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const isActive = (x: HashState) => x.access !== null && x.stage !== 'idle';
/** How a frame's row is marked on a step: the hit, probed, or neither (outlined when it changes). */
const rowMark = (x: HashState, f: number) =>
  x.stage === 'hit' && x.frame === f ? 'hit' : x.probed.includes(f) ? 'probed' : '';

export function Stage({
  machine,
  mode,
  state,
  prev,
  t,
}: {
  machine: Machine;
  mode: Mode;
  state: HashState;
  prev?: HashState;
  t: T;
}) {
  const { frames, buckets } = machine;
  const hashed = mode !== 'inverted';
  // A hashed table is per process; show the one that the current (or first) reference uses.
  const shownPid = state.access?.pid ?? machine.accesses[0]?.pid ?? 1;
  const bucketRows = Array.from({ length: buckets }, (_, b) => {
    const chain = frames
      .map((s, f) => ({ s, f }))
      .filter(({ s }) =>
        mode === 'hashed'
          ? !!s && s.pid === shownPid && hashVpn(s.vpn, buckets) === b
          : !!s && hashKey(s.pid, s.vpn, buckets) === b,
      );
    return { b, chain };
  });
  const tableTitle = t(mode === 'hashed' ? 'tbl.titleHashed' : 'tbl.title');
  const active = isActive(state);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="label mb-1">{tableTitle}</p>
          <table className="w-full border-collapse text-xs" aria-label={tableTitle}>
            <thead>
              <tr className="text-left text-muted">
                <th className="py-0.5 pr-2 font-medium">{t('tbl.frame')}</th>
                <th className="py-0.5 pr-2 font-medium">{t('tbl.owner')}</th>
                {hashed && <th className="py-0.5 font-medium">{t('tbl.bucket')}</th>}
              </tr>
            </thead>
            <tbody>
              {frames.map((s, f) => {
                const hit = state.stage === 'hit' && state.frame === f;
                const probed = state.probed.includes(f);
                const onPath = active && state.path.includes(f);
                const bucket = s
                  ? mode === 'hashed'
                    ? hashVpn(s.vpn, buckets)
                    : hashKey(s.pid, s.vpn, buckets)
                  : null;
                return (
                  <tr
                    key={f}
                    aria-current={state.probed.at(-1) === f ? 'true' : undefined}
                    className={`border-t border-border/60 ${
                      hit ? 'bg-ok/15 font-semibold' : probed ? 'bg-warn/20' : ''
                    } ${delta(changed(prev, state, (x) => rowMark(x, f)))}`}
                  >
                    <td className="py-0.5 pr-2 font-mono">{f}</td>
                    <td className="py-0.5 pr-2 font-mono">
                      {s ? `P${s.pid}, ${hex(s.vpn)}` : <span className="text-muted">—</span>}
                    </td>
                    {hashed && (
                      <td className={`py-0.5 font-mono ${onPath ? 'text-accent' : ''}`}>
                        {bucket ?? '—'}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {hashed && (
          <div>
            <p className="label mb-1">
              {mode === 'hashed' ? t('bkt.titleHashed', { pid: shownPid }) : t('bkt.titleAnchor')}
            </p>
            <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-xs">
              {bucketRows.map(({ b, chain }) => (
                <li
                  key={b}
                  className={`flex flex-wrap items-center gap-1 rounded border px-2 py-0.5 ${
                    state.bucket === b && active ? 'border-accent bg-accent/10' : 'border-border'
                  } ${delta(changed(prev, state, (x) => x.bucket === b && isActive(x)))}`}
                >
                  <span className="w-5 font-mono text-muted">{b}</span>
                  {chain.length === 0 && <span className="text-muted">{t('bkt.empty')}</span>}
                  {chain.map(({ s, f }, i) => (
                    <span key={f} className="flex items-center gap-1">
                      {i > 0 && <span aria-hidden="true">→</span>}
                      <span
                        className={`rounded px-1 font-mono ${
                          state.frame === f && state.stage === 'hit'
                            ? 'bg-ok/20'
                            : state.probed.includes(f)
                              ? 'bg-warn/25'
                              : 'bg-surface-2'
                        }`}
                      >
                        {mode === 'hashed' ? `${hex(s!.vpn)}→F${f}` : `F${f}`}
                      </span>
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <p className="m-0 text-xs text-muted">{t('size.line', { n: tableEntries(mode, machine) })}</p>
      <div>
        <p className="label mb-1">{t('res.title')}</p>
        {state.results.length === 0 ? (
          <span className="text-xs text-muted">{t('res.none')}</span>
        ) : (
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0 text-xs">
            {state.results.map((r, i) => (
              <li
                key={i}
                className={`rounded px-1.5 py-0.5 ${r.frame !== null ? 'bg-ok/15' : 'bg-err/15'} ${delta(prev !== undefined && i >= prev.results.length)}`}
              >
                {r.frame !== null
                  ? t('res.hit', {
                      pid: r.access.pid,
                      vpn: hex(r.access.vpn),
                      f: r.frame,
                      k: r.probes,
                    })
                  : t('res.fault', { pid: r.access.pid, vpn: hex(r.access.vpn), k: r.probes })}
              </li>
            ))}
          </ul>
        )}
      </div>
      <DeltaLegend />
    </div>
  );
}
