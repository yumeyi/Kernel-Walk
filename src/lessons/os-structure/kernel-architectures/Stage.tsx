import { useI18n } from '@/i18n/I18nProvider';
import type { Domain, State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const ROWS: Domain[] = ['app', 'kernel', 'fs', 'drv', 'hw'];

export function Stage({ state, t }: { state: State; t: T }) {
  const { withColon } = useI18n();
  const showServers = state.arch === 'micro';
  const rows = ROWS.filter((r) => showServers || (r !== 'fs' && r !== 'drv'));
  const stats: [StringKey, number | string][] = [
    ['stat.mode', state.mode],
    ['stat.ctx', state.ctx],
    ['stat.msg', state.msg + state.irp],
    ['stat.call', state.call],
    ['stat.ns', `${state.ns} ns`],
  ];
  return (
    <div className="flex flex-col gap-3 text-sm">
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {rows.map((r) => (
          <li
            key={r}
            className={`rounded-lg border-2 px-3 py-2 ${state.at === r ? 'border-accent bg-accent/15 font-semibold' : 'border-border bg-surface text-muted'}`}
          >
            {t(`domain.${r}` as StringKey)}
          </li>
        ))}
      </ol>
      <dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-lg border border-border px-2 py-1.5">
            <dt className="text-[11px] text-muted">{t(k)}</dt>
            <dd className="m-0 text-base font-semibold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="m-0 text-xs text-muted">
        {withColon(t('trust.title'))}
        {t('trust.note', { n: state.kernelComponents })}
      </p>
    </div>
  );
}
