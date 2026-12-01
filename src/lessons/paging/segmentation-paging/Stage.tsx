import { hx, type Card, type SegState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const ORDER: Card[] = ['logical', 'segment', 'linear', 'paging', 'physical'];

function Field({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-xs">
      <span className="text-muted">{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}

export function Stage({ state, t }: { state: SegState; t: T }) {
  const at = ORDER.indexOf(state.card);
  const faultCard = state.fault === 'limit' ? 'segment' : state.fault === 'pte' ? 'paging' : null;
  const cardClass = (c: Card) =>
    faultCard === c
      ? 'border-err bg-err/10'
      : state.card === c
        ? 'border-accent bg-accent/10'
        : ORDER.indexOf(c) < at
          ? 'border-border bg-surface-2'
          : 'border-border/60';
  const pending = t('f.pending');
  const { sel, descriptor: d } = state;
  return (
    <div className="flex flex-col gap-2">
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        <li
          className={`rounded-md border-2 p-2 ${cardClass('logical')}`}
          aria-current={state.card === 'logical' ? 'step' : undefined}
        >
          <p className="label mb-1">{t('card.logical')}</p>
          <Field label={t('f.selector')} value={hx(state.selector, 4)} />
          {sel && (
            <p className="m-0 flex flex-wrap gap-x-3 text-xs text-muted">
              <span>
                {t('f.index')} <span className="font-mono text-text">{sel.index}</span>
              </span>
              <span>
                {t('f.table')} <span className="font-mono text-text">{sel.ti}</span>
              </span>
              <span>
                {t('f.rpl')} <span className="font-mono text-text">{sel.rpl}</span>
              </span>
            </p>
          )}
          <Field label={t('f.offset')} value={hx(state.offset)} />
        </li>
        <li
          className={`rounded-md border-2 p-2 ${cardClass('segment')}`}
          aria-current={state.card === 'segment' ? 'step' : undefined}
        >
          <p className="label mb-1">{t('card.segment')}</p>
          {d && state.descAddr !== null && sel ? (
            <>
              <p className="m-0 text-xs text-muted">
                {t('f.descriptor', { index: sel.index, addr: hx(state.descAddr) })}
              </p>
              <Field label={t('f.base')} value={hx(d.base)} />
              <Field label={t('f.limit')} value={hx(d.limit, 5)} />
              <Field label={t('f.g')} value={d.g ? 1 : 0} />
              <Field label={t('f.dpl')} value={d.dpl} />
              <Field
                label={t('f.eff')}
                value={state.effLimit !== null ? hx(state.effLimit) : pending}
              />
              {state.fault === 'limit' && (
                <p className="m-0 text-xs font-semibold text-err">{t('f.limitFault')}</p>
              )}
            </>
          ) : (
            <p className="m-0 text-xs text-muted">{pending}</p>
          )}
        </li>
        <li
          className={`rounded-md border-2 p-2 ${cardClass('linear')}`}
          aria-current={state.card === 'linear' ? 'step' : undefined}
        >
          <p className="label mb-1">{t('card.linear')}</p>
          <p className="m-0 font-mono text-sm">
            {state.linear !== null ? hx(state.linear) : pending}
          </p>
        </li>
        <li
          className={`rounded-md border-2 p-2 ${cardClass('paging')}`}
          aria-current={state.card === 'paging' ? 'step' : undefined}
        >
          <p className="label mb-1">{t('card.paging')}</p>
          {state.dir !== null ? (
            <>
              <Field label={t('f.dir')} value={state.dir} />
              <Field label={t('f.tbl')} value={state.tbl!} />
              <Field label={t('f.pageOff')} value={hx(state.pageOff!, 3)} />
              {state.pdeAddr !== null && (
                <p className="m-0 text-xs">
                  {t('f.pde', { addr: hx(state.pdeAddr), frame: hx(state.ptFrame!, 3) })}
                </p>
              )}
              {state.pteAddr !== null && (
                <p
                  className={`m-0 text-xs ${state.fault === 'pte' ? 'font-semibold text-err' : ''}`}
                >
                  {state.fault === 'pte'
                    ? t('f.pteAbsent', { addr: hx(state.pteAddr) })
                    : t('f.pte', { addr: hx(state.pteAddr), frame: hx(state.frame!, 3) })}
                </p>
              )}
            </>
          ) : (
            <p className="m-0 text-xs text-muted">{pending}</p>
          )}
        </li>
        <li
          className={`rounded-md border-2 p-2 ${cardClass('physical')}`}
          aria-current={state.card === 'physical' ? 'step' : undefined}
        >
          <p className="label mb-1">{t('card.physical')}</p>
          <p className="m-0 font-mono text-sm">
            {state.physical !== null ? hx(state.physical) : pending}
          </p>
        </li>
      </ol>
      <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 text-sm">
        <dt className="text-muted">{t('stat.accesses')}</dt>
        <dd className="m-0 font-semibold">{state.accesses}</dd>
      </dl>
    </div>
  );
}
