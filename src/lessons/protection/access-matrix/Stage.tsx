import { ScrollArea } from '@/components/ScrollArea';
import { COLS, DOMS, cell, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

/** The matrix as a table. Renders `state` only; all rules live in the engine. */
export function Stage({ state, t }: { state: State; t: T }) {
  const colName = (c: string) => (c === 'printer' ? t('obj.printer') : c);
  return (
    <div className="flex flex-col gap-2">
      <ScrollArea label={t('matrix.label')}>
        <table className="w-full border-collapse text-xs" aria-label={t('matrix.label')}>
          <thead>
            <tr className="text-left text-muted">
              <th scope="col" className="px-2 py-1 font-medium">
                {t('matrix.domain')}
              </th>
              {COLS.map((c) => (
                <th key={c} scope="col" className="px-2 py-1 font-medium">
                  {colName(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DOMS.map((d) => {
              const here = d === state.current;
              return (
                <tr key={d} className={here ? 'bg-accent/10' : ''}>
                  <th scope="row" className="px-2 py-1.5 text-left font-semibold">
                    {d}
                    {here && (
                      <span className="ml-1 text-[10px] font-normal text-accent">
                        ▶ {t('matrix.current')}
                      </span>
                    )}
                  </th>
                  {COLS.map((c) => {
                    const toks = cell(state.matrix, d, c);
                    const hit = state.last?.dom === d && state.last.col === c;
                    return (
                      <td
                        key={c}
                        className={`border border-border/60 px-2 py-1.5 font-mono ${
                          hit
                            ? state.last!.ok
                              ? 'ring-2 ring-inset ring-ok'
                              : 'ring-2 ring-inset ring-err'
                            : ''
                        }`}
                      >
                        {/* i18n-ok: right tokens are code, set in font-mono */}
                        {toks.join(', ')}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollArea>
      <p className={`m-0 text-xs ${state.denied > 0 ? 'text-err' : 'text-muted'}`}>
        {t('matrix.denied', { n: state.denied })}
      </p>
      <p className="m-0 text-xs text-muted">{t('matrix.legend')}</p>
    </div>
  );
}
