import type { MlsState, Verdict } from './engine';
import { LEVELS } from './model';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** The level ladder and the two MLS checks. Renders `state` only; verdicts come from the engine. */
export function MlsStage({ state, t }: { state: MlsState; t: T }) {
  const level = (n: number) => t(`level.${state.model}.${n}` as StringKey);
  const badge = (v: Verdict | null) =>
    v === null ? (
      <span className="text-muted">… {t('verdict.pending')}</span>
    ) : v === 'allow' ? (
      <span className="font-semibold text-ok">✓ {t('verdict.allow')}</span>
    ) : (
      <span className="font-semibold text-err">✗ {t('verdict.deny')}</span>
    );
  const tag = (label: string) => (
    <span className="rounded border border-accent px-1.5 text-xs text-accent">{label}</span>
  );
  // highest level first, as on a classification ladder
  const rows = Array.from({ length: LEVELS }, (_, i) => LEVELS - 1 - i);
  return (
    <div className="grid gap-3 text-sm md:grid-cols-2">
      <section aria-label={t('mls.levels')} className="flex flex-col gap-1">
        <h3 className="label m-0">{t('mls.levels')}</h3>
        <ol className="m-0 flex list-none flex-col gap-1 p-0">
          {rows.map((n) => {
            const here = n === state.subj || n === state.obj;
            return (
              <li
                key={n}
                className={`flex flex-wrap items-center gap-2 rounded-md border px-3 py-1.5 ${
                  here ? 'border-accent bg-accent/10' : 'border-border bg-surface'
                }`}
              >
                <span className="min-w-0 flex-1 capitalize">{level(n)}</span>
                {n === state.subj && tag(t('mls.tag.subj'))}
                {n === state.obj && tag(t('mls.tag.obj'))}
              </li>
            );
          })}
        </ol>
        <p className="m-0 text-xs text-muted">
          {t(state.perm === 'read' ? 'mls.flow.read' : 'mls.flow.write')}
        </p>
      </section>
      <section aria-label={t('col.layers')} className="flex flex-col gap-1">
        <h3 className="label m-0">{t('col.layers')}</h3>
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          <li className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="m-0 text-xs font-semibold">{t('mls.check.cmp')}</p>
            <p className="m-0 text-sm">
              {state.cmp === null ? (
                <span className="text-muted">… {t('verdict.pending')}</span>
              ) : (
                t(`mls.short.${state.cmp}`)
              )}
            </p>
          </li>
          <li className="rounded-lg border border-border bg-surface px-3 py-2">
            <p className="m-0 text-xs font-semibold">{t('mls.check.rule')}</p>
            <p className="m-0 text-sm">{badge(state.rule)}</p>
            {state.rule && (
              <p className="m-0 text-xs text-muted">
                {t(`mls.rulename.${state.model}.${state.perm}`)}
              </p>
            )}
          </li>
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
