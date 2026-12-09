import { procFill, procInk } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import { chain, NAMES, NULL_TEXT, opAt, opText, PROGRAMS, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  state,
  t,
  onStep,
  full,
}: {
  state: State;
  t: T;
  onStep: (thread: 0 | 1) => void;
  full: boolean;
}) {
  const { withColon } = useI18n();
  const live = chain(state);
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('heap.title')}>
        <p className="label m-0 mb-2">{t('heap.title')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg border-2 border-accent bg-accent/10 px-3 py-2 text-center">
            <p className="m-0 text-[11px] text-muted">{t('heap.head')}</p>
            <p className="m-0 font-mono text-lg font-bold">
              {state.head.ptr ?? NULL_TEXT}
              {state.mode === 'tagged' && (
                <span className="ml-1 text-xs text-muted">v{state.head.tag}</span>
              )}
            </p>
          </div>
          <span aria-hidden="true" className="text-xl text-muted">
            →
          </span>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {Object.entries(state.heap).map(([name, node]) => {
              const inChain = live.includes(name);
              return (
                <li
                  key={name}
                  className={`flex min-w-[4.5rem] flex-col items-center rounded-lg border-2 px-2 py-1.5 text-center ${
                    node.freed
                      ? 'border-dashed border-muted bg-surface-2 text-muted'
                      : inChain
                        ? 'border-ok bg-ok/10'
                        : 'border-border'
                  }`}
                  aria-label={t('heap.node', { name })}
                >
                  <span className="font-mono text-base font-bold">{name}</span>
                  <span className="text-[11px]">
                    {withColon(t('heap.next'))}
                    <span className="font-mono">{node.next ?? NULL_TEXT}</span>
                  </span>
                  {node.freed && (
                    <span className="text-[10px] font-semibold text-err">{t('heap.freed')}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        <p className="m-0 mt-2 text-xs text-muted">
          {withColon(t('heap.chain'))}
          <span className="font-mono text-text">
            {live.length === 0 ? t('heap.empty') : live.join(' → ')}
          </span>
          {/* the note is prose (sans), the node names stay monospace (L-paging-09 class) */}
          {live.length > 0 && state.heap[live[live.length - 1]!]?.freed && (
            <span className="text-text">{t('heap.dangling')}</span>
          )}
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((th) => {
          const op = opAt(state, th);
          const regs = state.regs[th];
          return (
            <section
              key={th}
              className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
              style={{ borderColor: state.last === th ? procFill(th) : 'rgb(var(--border))' }}
              aria-label={NAMES[th]}
            >
              <p className="m-0 flex flex-wrap items-center gap-2 text-sm font-semibold">
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-xs"
                  style={{ background: procFill(th), color: procInk(th) }}
                >
                  {NAMES[th]}
                </span>
                <span className="text-xs font-normal text-muted">
                  {withColon(t('thread.regs'))}
                  <span className="font-mono text-text">
                    old={regs.old ?? NULL_TEXT} next={regs.next ?? NULL_TEXT}
                    {state.mode === 'tagged' && ` v=${regs.oldTag}`}
                  </span>
                </span>
              </p>
              <div
                tabIndex={0}
                role="region"
                aria-label={t('thread.code', { who: NAMES[th] })}
                className="max-h-72 overflow-y-auto"
              >
                <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[10.5px] leading-4">
                  {PROGRAMS[th].map((o, i) => {
                    const isNext = op !== undefined && i === state.pc[th];
                    return (
                      <li
                        key={i}
                        aria-current={isNext ? 'step' : undefined}
                        className={`flex items-start gap-1.5 rounded border px-1.5 py-0.5 ${
                          isNext
                            ? 'border-accent bg-accent/10 font-semibold'
                            : i < state.pc[th]
                              ? 'border-transparent text-muted'
                              : 'border-border'
                        }`}
                      >
                        <span aria-hidden="true" className="w-2.5 shrink-0">
                          {isNext ? '▶' : ''}
                        </span>
                        <span className="w-5 shrink-0 text-muted">@{i}</span>
                        <span className="min-w-0 break-words">
                          {opText(o, PROGRAMS[th].length)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
              <button
                type="button"
                className="btn btn-primary px-2 py-1 text-xs"
                disabled={op === undefined || full}
                onClick={() => onStep(th)}
              >
                {op === undefined ? t('thread.finished') : t('thread.step', { who: NAMES[th] })}
              </button>
            </section>
          );
        })}
      </div>

      {state.corrupt && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t(state.corrupt === 'dangling' ? 'banner.dangling' : 'banner.cycle')}
        </p>
      )}
      <p className="m-0 text-xs text-muted">{t('thread.retries', { n: state.casFailures })}</p>
    </div>
  );
}
