import { usePunctuation } from '@/i18n/I18nProvider';
import { TCP_STATE, type Side, type SockState, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/**
 * Client and server sit side by side from `sm` up and are stacked (client on top) below it, so a
 * message's arrow points right/left or down/up with the layout.
 */
function WireText({ text }: { text: string }) {
  return (
    <>
      {text.split(/([→←])/).map((part, i) =>
        part === '→' || part === '←' ? (
          <span key={i}>
            <span className="sm:hidden">{part === '→' ? '↓' : '↑'}</span>
            <span className="hidden sm:inline">{part}</span>
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** The RFC 9293 name of a TCP-only state, after the prose label (S-ipc-14). */
function TcpName({ st }: { st: SockState }) {
  const name = TCP_STATE[st];
  return name ? <span className="font-mono text-muted"> · {name}</span> : null;
}

function Box({
  title,
  side,
  active,
  blocked,
  backlog,
  backlogMax,
  received,
  t,
}: {
  title: StringKey;
  side: Side;
  active: boolean;
  /** The call this side is stuck in, if any. */
  blocked?: StringKey | null;
  backlog?: number;
  backlogMax?: number;
  received: string[];
  t: T;
}) {
  const st = (x: SockState) => t(`st.${x}` as StringKey);
  const listed = side.conn !== undefined || side.more !== undefined;
  const { withColon, joinList } = usePunctuation();
  return (
    <section
      aria-label={t(title)}
      className={`rounded-lg border-2 px-3 py-2 ${active ? 'border-accent bg-accent/10' : 'border-border bg-surface'}`}
    >
      <h3 className="m-0 text-sm font-semibold">{t(title)}</h3>
      <p className="m-0 text-xs">
        {listed
          ? t(side.inherited?.includes(side.fds[0] ?? -1) ? 'sock.lineInherited' : 'sock.line', {
              fd: side.fds[0] ?? 0,
              st: st(side.state),
            })
          : st(side.state)}
        <TcpName st={side.state} />
      </p>
      {side.conn && (
        <p className="m-0 text-xs">
          {t(side.conn.closed ? 'sock.lineClosed' : 'sock.line', {
            fd: side.conn.fd,
            st: st(side.conn.state),
          })}
          <TcpName st={side.conn.state} />
        </p>
      )}
      {side.more?.map((m) => (
        <p key={m.fd} className="m-0 text-xs">
          {t('sock.line', { fd: m.fd, st: st(m.state) })}
          <TcpName st={m.state} />
        </p>
      ))}
      <p className="m-0 text-xs">
        {withColon(t('fds'))}
        {side.fds.length ? <span className="font-mono">{joinList(side.fds)}</span> : t('fds.none')}
      </p>
      {blocked && <p className="m-0 text-xs font-semibold text-warn">{t(blocked)}</p>}
      {backlogMax !== undefined ? (
        <p className={`m-0 text-xs ${backlog === backlogMax ? 'font-semibold text-warn' : ''}`}>
          {t('accept.queueOf', { n: backlog ?? 0, max: backlogMax })}
        </p>
      ) : backlog ? (
        <p className="m-0 text-xs">{t('accept.queue', { n: backlog })}</p>
      ) : null}
      <p className="m-0 mt-1 text-[11px] text-muted">
        {withColon(t('recv.title'))}
        <span className="font-mono">{received.join(' | ') || '—'}</span>
      </p>
    </section>
  );
}

export function Stage({ state, t }: { state: State; t: T }) {
  const a = state.actor;
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <Box
          title="side.client"
          side={state.client}
          active={a === 'client' || a === 'both'}
          blocked={
            state.clientBlocked
              ? 'blocked.connect'
              : state.clientWaitIn === 'read'
                ? 'blocked.read'
                : state.clientWaitIn === 'recvfrom'
                  ? 'blocked.recvfrom'
                  : null
          }
          received={state.received.client}
          t={t}
        />
        <div
          className="rounded-lg border-2 border-dashed border-border px-3 py-2 text-center"
          aria-label={t('wire.title')}
        >
          <p className="label m-0">{t('wire.title')}</p>
          {state.clock !== undefined && (
            <p className="m-0 text-[11px] tabular-nums text-muted">
              {t('clock', { s: state.clock })}
            </p>
          )}
          {state.wire === null ? (
            <p className="m-0 min-w-32 text-xs">{t('wire.idle')}</p>
          ) : typeof state.wire === 'string' ? (
            <p className="m-0 min-w-32 font-mono text-xs">
              <WireText text={state.wire} />
            </p>
          ) : (
            <p className="m-0 min-w-32 text-xs">
              <WireText text={t(state.wire.key, { msg: state.wire.msg })} />
            </p>
          )}
        </div>
        <Box
          title="side.server"
          side={state.server}
          active={a === 'server' || a === 'both'}
          blocked={
            state.serverSleeping
              ? 'blocked.sleep'
              : state.serverBlocked
                ? // a TCP server blocks in accept() on its listening socket; UDP has no accept()
                  state.server.state === 'listening'
                  ? 'blocked.accept'
                  : 'blocked.recvfrom'
                : state.serverWaitIn === 'read'
                  ? 'blocked.read'
                  : null
          }
          backlog={state.backlog}
          backlogMax={state.backlogMax}
          received={state.received.server}
          t={t}
        />
      </div>
    </div>
  );
}
