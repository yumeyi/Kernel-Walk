import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { useI18n } from '@/i18n/I18nProvider';
import {
  frameOwners,
  LIMITS,
  permString,
  type Pid,
  type ProtectionInput,
  type ProtectionState,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Table({
  pid,
  input,
  state,
  t,
}: {
  pid: Pid;
  input: ProtectionInput;
  state: ProtectionState;
  t: T;
}) {
  const proc = input[pid];
  const mine = state.access?.pid === pid && state.stage !== 'idle';
  return (
    <div className={`rounded border p-2 ${mine ? 'border-accent' : 'border-border'}`}>
      <p className="label mb-1 flex justify-between">
        <span>{t('pt.title', { pid })}</span>
        <span
          className={`font-mono ${mine && state.stage === 'range' ? 'font-semibold text-err' : ''}`}
        >
          {t('pt.ptlr', { n: proc.ptlr })}
        </span>
      </p>
      <table className="w-full border-collapse text-xs" aria-label={t('pt.title', { pid })}>
        <thead>
          <tr className="text-left text-muted">
            <th className="py-0.5 pr-1 font-medium">{t('pt.page')}</th>
            <th className="py-0.5 pr-1 font-medium">{t('pt.valid')}</th>
            <th className="py-0.5 pr-1 font-medium">{t('pt.perm')}</th>
            <th className="py-0.5 font-medium">{t('pt.frame')}</th>
          </tr>
        </thead>
        <tbody>
          {proc.table.map((e, p) => {
            const outside = p >= proc.ptlr;
            // a PTLR range fault is raised before any entry is read: no row is selected
            const on = mine && state.page === p && !outside && state.stage !== 'range';
            const bad = on && (state.stage === 'fault' || state.stage === 'denied');
            return (
              <tr
                key={p}
                aria-current={on ? 'true' : undefined}
                className={`border-t border-border/60 ${outside ? 'opacity-50' : ''} ${
                  bad ? 'bg-err/15' : on ? 'bg-accent/15 font-semibold' : ''
                }`}
              >
                <td className="py-0.5 pr-1 font-mono">{p}</td>
                <td className="py-0.5 pr-1 font-mono">{e.valid ? 1 : 0}</td>
                <td className="py-0.5 pr-1 font-mono">{permString(e)}</td>
                <td className="py-0.5 font-mono">{e.valid ? e.frame : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Stage({
  input,
  state,
  prev,
  t,
}: {
  input: ProtectionInput;
  state: ProtectionState;
  prev?: ProtectionState;
  t: T;
}) {
  const { joinList } = useI18n();
  const owners = frameOwners(input);
  return (
    <div className="flex flex-col gap-3" role="group" aria-label={t('diagram.label')}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Table pid="A" input={input} state={state} t={t} />
        <Table pid="B" input={input} state={state} t={t} />
      </div>
      <div>
        <p className="label mb-1">{t('mem.title')}</p>
        <ol className="m-0 grid list-none gap-0.5 p-0 text-xs sm:grid-cols-2">
          {Array.from({ length: LIMITS.frames }, (_, f) => {
            const list = owners[f]!;
            const target = state.physical !== null && state.frame === f;
            const shared = list.length > 1;
            return (
              <li
                key={f}
                className={`flex items-center gap-2 rounded border px-2 py-0.5 ${
                  target ? 'border-ok bg-ok/15 font-semibold' : 'border-border'
                } ${delta(changed(prev, state, (s) => s.physical !== null && s.frame === f))}`}
              >
                <span className="w-14 shrink-0 text-muted">{t('mem.frame', { n: f })}</span>
                {/* sans: the zh list separator 、 is full-width */}
                <span>
                  {list.length ? (
                    joinList(list.map((o) => `${o.pid}.P${o.page}`))
                  ) : (
                    <span className="font-sans text-muted">{t('mem.free')}</span>
                  )}
                </span>
                {shared && (
                  <span className="ml-auto rounded bg-accent/15 px-1 text-[10px] text-accent">
                    {t('mem.shared')}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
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
                  op: r.access.op,
                  a: r.access.address,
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
