import { Metric, MetricGrid } from '@/components/Metric';
import type { Msg, State, Status } from './engine';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Params) => string;

const TONE: Record<Status, string> = {
  idle: 'border-border bg-surface',
  waiting: 'border-warn bg-warn/10',
  cs: 'border-ok bg-ok/10',
  down: 'border-err bg-err/10 text-muted',
  leader: 'border-accent bg-accent/10',
  electing: 'border-warn bg-warn/10',
  yielded: 'border-border bg-surface',
};

/** Process cards, this step’s messages and the running total. Renders `state` only. */
export function Stage({
  state,
  t,
  algo,
}: {
  state: State;
  t: T;
  algo: 'central' | 'ricart' | 'token' | 'bully';
}) {
  const role = (p: number): StringKey | null => {
    // a crashed coordinator is no longer anyone's coordinator
    if (state.special !== p || state.status[p - 1] === 'down') return null;
    return algo === 'central'
      ? 'role.coord'
      : algo === 'token'
        ? 'role.token'
        : algo === 'bully' && state.status[p - 1] === 'leader'
          ? 'role.leader'
          : algo === 'bully'
            ? 'role.coord'
            : null;
  };
  const who = (v: Msg['to']) =>
    v === 'all' ? t('to.all') : Array.isArray(v) ? v.map((p) => `P${p}`) : `P${v}`;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <section
        aria-label={t('col.procs')}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
      >
        {state.status.map((st, i) => {
          const p = i + 1;
          const r = role(p);
          return (
            <div key={p} className={`rounded-lg border-2 px-3 py-2 ${TONE[st]}`}>
              <p className="m-0 font-semibold">{t('proc.title', { p })}</p>
              <p className="m-0 text-xs">{t(`st.${st}` as StringKey)}</p>
              {r && <p className="m-0 text-[11px] font-semibold text-accent">{t(r)}</p>}
              {state.stamps[i] != null && (
                <p className="m-0 font-mono text-[11px] text-muted">ts = {state.stamps[i]}</p>
              )}
            </div>
          );
        })}
      </section>
      <section aria-label={t('msgs.label')} className="flex flex-col gap-0.5">
        <h3 className="label m-0">{t('msgs.label')}</h3>
        {state.msgs.filter((m) => m.count > 0).length === 0 ? (
          <p className="m-0 text-xs text-muted">{t('msgs.none')}</p>
        ) : (
          <ul className="m-0 list-none p-0 text-xs">
            {state.msgs
              .filter((m) => m.count > 0)
              .map((m, i) => (
                <li key={i}>
                  {t('msg.line', {
                    count: m.count,
                    label: m.noteKey
                      ? t('msg.noted', { label: m.label, note: t(m.noteKey) })
                      : m.label,
                    from: who(m.from),
                    to: who(m.to),
                  })}
                </li>
              ))}
          </ul>
        )}
      </section>
      <MetricGrid>
        <Metric label={t('metric.total')} value={String(state.total)} />
      </MetricGrid>
    </div>
  );
}
