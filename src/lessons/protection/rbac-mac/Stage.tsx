import { useI18n } from '@/i18n/I18nProvider';
import { OBJS, PROCS } from './model';
import type { State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** The request and the three layers. Renders `state` only; verdicts come from the engine. */
export function Stage({ state, t }: { state: State; t: T }) {
  const { tl, withColon } = useI18n();
  const p = PROCS.find((x) => x.id === state.proc) ?? PROCS[0]!;
  const o = OBJS.find((x) => x.id === state.obj) ?? OBJS[0]!;
  const badge = (v: 'allow' | 'deny' | null) =>
    v === null ? (
      <span className="text-muted">… {t('verdict.pending')}</span>
    ) : v === 'allow' ? (
      <span className="font-semibold text-ok">✓ {t('verdict.allow')}</span>
    ) : (
      <span className="font-semibold text-err">✗ {t('verdict.deny')}</span>
    );
  const layer = (
    id: 'dac' | 'rbac' | 'te',
    verdict: 'allow' | 'deny' | null,
    detail: StringKey | null,
  ) => (
    <li key={id} className="rounded-lg border border-border bg-surface px-3 py-2">
      <p className="m-0 text-xs font-semibold">{t(`layer.${id}` as StringKey)}</p>
      <p className="m-0 text-sm">{badge(verdict)}</p>
      {detail && <p className="m-0 text-xs text-muted">{t(detail)}</p>}
    </li>
  );
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section aria-label={t('col.request')} className="flex flex-col gap-1">
        <h3 className="label m-0">{t('col.request')}</h3>
        <p className="m-0">
          <span className="text-xs text-muted">{withColon(t('req.proc'))}</span>
          {tl(p.label)}
        </p>
        <p className="m-0 text-xs">
          {t('req.context', { user: p.user, role: p.role, domain: p.domain, uid: p.uid })}
        </p>
        <p className="m-0">
          <span className="text-xs text-muted">{withColon(t('req.obj'))}</span>
          {tl(o.label)} —{' '}
          <span className="font-semibold">{t(`perm.${state.perm}` as StringKey)}</span>
        </p>
        <p className="m-0 text-xs">
          {t('req.file', { path: o.path, type: o.type, owner: o.owner, mode: o.mode })}
        </p>
      </section>
      <section aria-label={t('col.layers')} className="flex flex-col gap-1">
        <h3 className="label m-0">{t('col.layers')}</h3>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {layer(
            'dac',
            state.dac?.verdict ?? null,
            state.dac ? (`detail.${state.dac.via}` as StringKey) : null,
          )}
          {layer(
            'rbac',
            state.rbac?.verdict ?? null,
            state.rbac ? (`detail.${state.rbac.why}` as StringKey) : null,
          )}
          {layer(
            'te',
            state.te?.verdict ?? null,
            state.te ? (state.te.rule ? 'detail.rule' : 'detail.norule') : null,
          )}
          <li
            className={`rounded-lg border-2 px-3 py-2 ${
              state.final === 'allow'
                ? 'border-ok'
                : state.final === 'deny'
                  ? 'border-err'
                  : 'border-border'
            }`}
          >
            <p className="m-0 text-xs font-semibold">{t('layer.final')}</p>
            <p className="m-0 text-sm">{badge(state.final)}</p>
          </li>
        </ol>
      </section>
    </div>
  );
}
