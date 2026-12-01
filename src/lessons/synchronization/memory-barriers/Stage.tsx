import { procFill, procInk } from '@/components/procColor';
import { useI18n } from '@/i18n/I18nProvider';
import {
  canDrain,
  canStep,
  NAMES,
  opText,
  programs,
  shownVars,
  type Action,
  type State,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function Stage({
  state,
  t,
  onAction,
  full,
}: {
  state: State;
  t: T;
  onAction: (a: Action) => void;
  full: boolean;
}) {
  const { withColon } = useI18n();
  const progs = programs(state.scenario, state.fence);
  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-lg border-2 border-border p-3" aria-label={t('mem.title')}>
        <p className="label m-0 mb-2">{t('mem.title')}</p>
        <ul className="m-0 flex list-none flex-wrap gap-x-6 gap-y-1 p-0">
          {shownVars(state.scenario).map((v) => (
            <li key={v} className="flex items-baseline gap-2">
              <span className="font-mono text-sm text-muted">{v}</span>
              <span className="font-mono text-xl font-bold">{state.mem[v]}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {([0, 1] as const).map((th) => {
          const can = canStep(state, th);
          const regs = Object.entries(state.regs[th]);
          return (
            <section
              key={th}
              className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
              style={{ borderColor: state.last === th ? procFill(th) : 'rgb(var(--border))' }}
              aria-label={t('cpu.title', { who: NAMES[th] })}
            >
              <p className="m-0 flex items-center gap-2 text-sm font-semibold">
                <span
                  className="rounded px-1.5 py-0.5 font-mono text-xs"
                  style={{ background: procFill(th), color: procInk(th) }}
                >
                  {NAMES[th]}
                </span>
                <span className="text-xs font-normal text-muted">
                  {withColon(t('cpu.regs'))}
                  <span className="font-mono text-text">
                    {regs.length ? regs.map(([k, v]) => `${k}=${v}`).join(' ') : '—'}
                  </span>
                </span>
              </p>
              <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[11px] leading-4">
                {progs[th].map((op, i) => {
                  const isNext = can !== 'done' && i === state.pc[th];
                  return (
                    <li
                      key={i}
                      aria-current={isNext ? 'step' : undefined}
                      className={`flex items-start gap-1.5 rounded border px-1.5 py-0.5 ${
                        isNext
                          ? can === 'fence'
                            ? 'border-warn bg-warn/10 font-semibold'
                            : 'border-accent bg-accent/10 font-semibold'
                          : 'border-border'
                      }`}
                    >
                      <span aria-hidden="true" className="w-2.5 shrink-0">
                        {isNext ? '▶' : ''}
                      </span>
                      <span className="min-w-0 break-words">{opText(op)}</span>
                    </li>
                  );
                })}
              </ol>
              <div>
                <p className="label mb-1">{t('cpu.buffer')}</p>
                {state.buffers[th].length === 0 ? (
                  <span className="text-xs text-muted">{t('cpu.empty')}</span>
                ) : (
                  <ol className="m-0 flex list-none gap-1 p-0">
                    {state.buffers[th].map((b, i) => (
                      <li
                        key={i}
                        className="rounded border border-warn/60 bg-warn/10 px-1.5 py-0.5 font-mono text-[11px]"
                      >
                        {b.addr}={b.value}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn btn-primary px-2 py-1 text-xs"
                  disabled={can !== 'ok' || full}
                  onClick={() => onAction({ kind: 'step', thread: th })}
                >
                  {can === 'done'
                    ? t('cpu.finished')
                    : can === 'fence'
                      ? t('cpu.fenceWait')
                      : t('cpu.step', { who: NAMES[th] })}
                </button>
                {state.model === 'tso' && (
                  <button
                    type="button"
                    className="btn px-2 py-1 text-xs"
                    disabled={!canDrain(state, th) || full}
                    onClick={() => onAction({ kind: 'drain', thread: th })}
                  >
                    {t('cpu.drain', { who: NAMES[th] })}
                  </button>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {state.violated && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.violation')}
        </p>
      )}
    </div>
  );
}
