import { procFill } from '@/components/procColor';
import { usePunctuation } from '@/i18n/I18nProvider';
import { LIMITS, type Receiver, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function Proc({
  name,
  blocked,
  held,
  color,
  active,
  t,
}: {
  name: 'P' | Receiver;
  blocked: boolean;
  held?: number | null;
  color: number;
  active: boolean;
  t: T;
}) {
  return (
    <div
      className={`rounded-lg border-2 px-3 py-2 ${blocked ? 'bg-warn/10' : 'bg-surface'} ${active ? 'ring-2 ring-accent' : ''}`}
      style={{ borderColor: procFill(color) }}
    >
      <p className="m-0 font-semibold">{t(`proc.${name}` as StringKey)}</p>
      <p className={`m-0 text-xs font-semibold ${blocked ? 'text-warn' : 'text-ok'}`}>
        {t(blocked ? 'state.blocked' : 'state.ready')}
      </p>
      {held != null && <p className="m-0 font-mono text-xs">m{held}</p>}
    </div>
  );
}

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = usePunctuation();
  const { cfg } = state;
  const cap = cfg.capacity === 'unbounded' ? '∞' : String(cfg.capacity);
  const shown = state.queue.slice(0, LIMITS.unboundedDisplay);
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_2fr_1fr]">
        <Proc
          name="P"
          blocked={state.blockedSend !== null}
          held={state.blockedSend}
          color={0}
          active={state.last === 'P'}
          t={t}
        />
        <section
          aria-label={t(cfg.addressing === 'direct' ? 'link.direct' : 'link.indirect')}
          className="rounded-lg border-2 border-dashed border-border px-3 py-2"
        >
          <h3 className="label m-0">
            {t(cfg.addressing === 'direct' ? 'link.direct' : 'link.indirect')}
          </h3>
          <p className="m-0 text-[11px] text-muted">{t('link.cap', { c: cap })}</p>
          {shown.length === 0 ? (
            <p className="m-0 text-xs text-muted">{t('link.empty')}</p>
          ) : (
            <ul className="m-0 mt-1 flex list-none flex-wrap gap-1 p-0">
              {shown.map((m) => (
                <li
                  key={m}
                  className="rounded border-2 px-2 py-0.5 font-mono text-xs"
                  style={{ borderColor: procFill(m - 1) }}
                >
                  m{m}
                </li>
              ))}
              {state.queue.length > shown.length && <li className="text-xs text-muted">…</li>}
            </ul>
          )}
        </section>
        <div className="flex flex-col gap-2">
          <Proc
            name="Q"
            blocked={state.blockedRecv.includes('Q')}
            color={1}
            active={state.last === 'Q'}
            t={t}
          />
          {cfg.addressing === 'indirect' && (
            <Proc
              name="R"
              blocked={state.blockedRecv.includes('R')}
              color={2}
              active={state.last === 'R'}
              t={t}
            />
          )}
        </div>
      </div>
      <p className="m-0 text-xs">
        <strong>{withColon(t('stat.delivered'))}</strong>
        <span className="font-mono">
          {state.delivered.map((d) => `m${d.msg}→${d.to}`).join('  ') || '—'}
        </span>
      </p>
      <p className="m-0 text-xs">
        <strong>{withColon(t('stat.dropped'))}</strong>
        <span className="font-mono">
          {state.dropped.map((m) => `m${m}`).join(' ') || '—'}
        </span> · {withColon(t('stat.empties'))}
        {state.empties}
      </p>
    </div>
  );
}
