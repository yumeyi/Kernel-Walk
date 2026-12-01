import { Metric, MetricGrid } from '@/components/Metric';
import { CLIENTS, type State } from './engine';
import type { Params } from '@/i18n/locales';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Params) => string;

/** Server, both clients and the tally. Renders `state` only. */
export function Stage({ state, t }: { state: State; t: T }) {
  const afs = state.mode === 'afs';
  return (
    <div className="flex flex-col gap-3 text-sm">
      <div className="grid gap-3 md:grid-cols-3">
        <section
          aria-label={t('col.server')}
          className="rounded-lg border-2 border-accent px-3 py-2"
        >
          <h3 className="label m-0">{t('col.server')}</h3>
          <p className="m-0">{t('server.file', { v: state.server })}</p>
          <p className="m-0 text-xs text-muted">
            {afs
              ? t('server.state.afs', {
                  list: state.callbacks.length ? [...state.callbacks] : t('server.none'),
                })
              : t('server.state.nfs')}
          </p>
        </section>
        {CLIENTS.map((c) => {
          const me = state.clients[c];
          const hit = state.lastRead?.client === c;
          return (
            <section
              key={c}
              aria-label={t('client.title', { c })}
              className={`rounded-lg border-2 px-3 py-2 ${hit ? (state.lastRead!.stale ? 'border-err' : 'border-ok') : 'border-border'}`}
            >
              <h3 className="label m-0">{t('client.title', { c })}</h3>
              <p className="m-0 text-xs font-semibold">
                {t(me.open ? 'client.open' : 'client.closed')}
              </p>
              <p className="m-0 text-xs">
                {me.cache === null ? t('client.nocache') : t('client.cache', { v: me.cache })}
              </p>
              {!afs && me.cache !== null && (
                <p className="m-0 text-[11px] text-muted">
                  {t('client.trust', { t: me.validUntil })}
                </p>
              )}
              {afs && me.cache !== null && (
                <p className="m-0 text-[11px] text-muted">
                  {t('client.callback', {
                    state: t(me.callback ? 'client.cb.ok' : 'client.cb.broken'),
                  })}
                </p>
              )}
              {me.dirty && <p className="m-0 text-[11px] text-warn">{t('client.dirty')}</p>}
            </section>
          );
        })}
      </div>
      {state.lastRead && (
        <p className={`m-0 text-xs font-semibold ${state.lastRead.stale ? 'text-err' : 'text-ok'}`}>
          {t('read.last', { c: state.lastRead.client, v: state.lastRead.version })} —{' '}
          {t(state.lastRead.stale ? 'read.stale' : 'read.fresh')}
        </p>
      )}
      <MetricGrid>
        <Metric label={t('metric.time')} value={String(state.now)} />
        <Metric label={t('metric.msgs')} value={String(state.messages)} />
        <Metric label={t('metric.stale')} value={String(state.staleReads)} />
      </MetricGrid>
    </div>
  );
}
