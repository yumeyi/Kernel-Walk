import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useI18n } from '@/i18n/I18nProvider';
import { FILE_PAGES, type MapState, type Pid, type Stats } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** Private copies in compact notation (owner:page→frame version). */
const privateText = (x: MapState) =>
  x.frames
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => f.kind === 'private')
    .map(({ f, i }) => `${f.owner}:p${f.page}→#${i} v${f.version}`)
    .join('  ');
const STATS = [
  ['st.major', (st: Stats) => st.majorFaults],
  ['st.minor', (st: Stats) => st.minorFaults],
  ['st.reads', (st: Stats) => st.diskReads],
  ['st.writes', (st: Stats) => st.diskWrites],
  ['st.syscalls', (st: Stats) => st.syscalls],
  ['st.copies', (st: Stats) => st.bufferCopies],
  ['st.cow', (st: Stats) => st.cowCopies],
] as const;

function Table({ pid, state, prev, t }: { pid: Pid; state: MapState; prev?: MapState; t: T }) {
  const mode = state.maps[pid];
  return (
    <div className="rounded border border-border p-2">
      <p className="label mb-1">
        {t('pt.title', { pid })}
        {mode && (
          <span className="ml-2 rounded bg-accent/20 px-1 font-mono text-[0.7rem] font-normal">
            {t(mode === 'shared' ? 'pt.mode.shared' : 'pt.mode.private')}
          </span>
        )}
      </p>
      {!mode ? (
        <p className="m-0 text-xs text-muted">{t('pt.none')}</p>
      ) : (
        <table className="w-full border-collapse text-xs" aria-label={t('pt.title', { pid })}>
          <thead>
            <tr className="text-left text-muted">
              <th className="py-0.5 pr-1 font-medium">{t('pt.page')}</th>
              <th className="py-0.5 pr-1 font-medium">{t('pt.target')}</th>
              <th className="py-0.5 font-medium">{t('pt.perm')}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: FILE_PAGES }, (_, p) => {
              const e = state.pte[pid][p]!;
              const target = (x: MapState) => {
                const pe = x.pte[pid][p]!;
                return pe.present ? `${x.frames[pe.frame!]!.kind}#${pe.frame}` : '';
              };
              const perm = (x: MapState) => {
                const pe = x.pte[pid][p]!;
                return pe.present ? pe.writable : null;
              };
              const viaMap = state.op?.kind === 'access';
              const on = viaMap && state.focus?.pid === pid && state.focus.page === p;
              const priv = e.present && state.frames[e.frame!]!.kind === 'private';
              const fault =
                on &&
                (state.stage === 'major-fault' ||
                  state.stage === 'minor-fault' ||
                  state.stage === 'wp-fault');
              return (
                <tr
                  key={p}
                  aria-current={on ? 'true' : undefined}
                  className={`border-t border-border/60 ${on ? 'bg-accent/15 font-semibold' : ''}`}
                >
                  <td className="py-0.5 pr-1 font-mono">{p}</td>
                  <td className={`py-0.5 pr-1 ${delta(changed(prev, state, target))}`}>
                    {e.present ? (
                      <span>{t(priv ? 'pt.private' : 'pt.cache', { f: e.frame! })}</span>
                    ) : (
                      <span className="text-muted">{t('pt.empty')}</span>
                    )}
                  </td>
                  <td className={`py-0.5 ${delta(changed(prev, state, perm))}`}>
                    {fault && (
                      <span className="mr-1 rounded bg-warn/25 px-1 font-semibold">
                        {t('pt.fault')}
                      </span>
                    )}
                    {e.present && (
                      <span className="font-mono">{e.writable ? t('pt.rw') : t('pt.ro')}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function Stage({ state, prev, t }: { state: MapState; prev?: MapState; t: T }) {
  const { withColon } = useI18n();
  const priv = state.frames.map((f, i) => ({ f, i })).filter(({ f }) => f.kind === 'private');
  // The version a read observed or a write produced, for accesses and read()/write().
  const op = state.op;
  const seen =
    state.seen !== null && op && (op.kind === 'access' || op.kind === 'syscall')
      ? { pid: op.pid, page: op.page, write: op.write, v: state.seen }
      : null;
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Table pid="A" state={state} prev={prev} t={t} />
        <Table pid="B" state={state} prev={prev} t={t} />
      </div>
      {seen && (
        <p className="m-0 rounded border border-accent/40 bg-accent/10 px-2 py-1 text-sm">
          {t(seen.write ? 'seen.write' : 'seen.read', { pid: seen.pid, p: seen.page, v: seen.v })}
        </p>
      )}
      <div>
        <p className="label mb-1">{t('file.title')}</p>
        <table className="w-full border-collapse text-xs" aria-label={t('file.title')}>
          <thead>
            <tr className="text-left text-muted">
              <th className="py-0.5 pr-1 font-medium">{t('file.page')}</th>
              <th className="py-0.5 pr-1 font-medium">{t('file.cache')}</th>
              <th className="py-0.5 font-medium">{t('file.disk')}</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: FILE_PAGES }, (_, p) => {
              const f = state.cache[p];
              const fr = f === null || f === undefined ? null : state.frames[f]!;
              const on = state.focus?.page === p;
              const cacheCell = (x: MapState) => {
                const c = x.cache[p];
                if (c === null || c === undefined) return '';
                const cf = x.frames[c]!;
                return `${c}:${cf.version}:${cf.dirty}`;
              };
              return (
                <tr key={p} className={`border-t border-border/60 ${on ? 'bg-accent/10' : ''}`}>
                  <td className="py-0.5 pr-1 font-mono">{p}</td>
                  <td className={`py-0.5 pr-1 ${delta(changed(prev, state, cacheCell))}`}>
                    {fr ? (
                      <span>
                        {t('pt.cache', { f: f! })} ·{' '}
                        <span className="font-mono">v{fr.version}</span>{' '}
                        <span
                          className={`rounded px-1 font-sans ${fr.dirty ? 'bg-warn/25' : 'bg-ok/20'}`}
                        >
                          {t(fr.dirty ? 'file.dirty' : 'file.clean')}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted">{t('file.notCached')}</span>
                    )}
                  </td>
                  <td
                    className={`py-0.5 font-mono ${delta(changed(prev, state, (x) => x.disk[p]))}`}
                  >
                    v{state.disk[p]}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {priv.length > 0 && (
          <p className="mb-0 mt-1.5 text-xs">
            <span className="text-muted">{withColon(t('file.private'))}</span>
            {/* Compact notation on screen; spelled out for screen readers. */}
            <span
              className={`font-mono ${delta(changed(prev, state, privateText))}`}
              aria-hidden="true"
            >
              {privateText(state)}
            </span>
            <span className="sr-only">
              {priv
                .map(({ f, i }) =>
                  t('file.privateItem', { owner: f.owner ?? '', p: f.page, f: i, v: f.version }),
                )
                .join('; ')}
            </span>
          </p>
        )}
      </div>
      <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 text-sm sm:grid-cols-[auto_auto_auto_auto] sm:gap-x-4">
        {STATS.map(([k, pick]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{t(k)}</dt>
            <dd
              className={`m-0 font-semibold tabular-nums ${delta(changed(prev, state, (x) => pick(x.stats)))}`}
            >
              {pick(state.stats)}
            </dd>
          </div>
        ))}
      </dl>
      <DeltaLegend />
    </div>
  );
}
