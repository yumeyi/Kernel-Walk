import { InlineCode } from '@/components/InlineCode';
import { procFill, procInk } from '@/components/procColor';
import {
  inCS,
  PROGRAMS,
  procStatus,
  SHARED_VARS,
  varLabel,
  varText,
  type ProcId,
  type State,
} from './engine';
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
  onStep: (p: ProcId) => void;
  full: boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr]">
        <ProcessCard state={state} p={0} t={t} onStep={onStep} full={full} />
        <section
          className="flex min-w-[9rem] flex-col gap-2 rounded-lg border-2 border-border p-3"
          aria-label={t('vars.title')}
        >
          <p className="label m-0 text-center">{t('vars.title')}</p>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-sm">
            {SHARED_VARS[state.algo].map((k) => (
              <div key={k} className="contents">
                <dt className="text-muted">{varLabel(k)}</dt>
                <dd className="m-0 text-right font-semibold">{varText(k, state.vars[k]!)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <ProcessCard state={state} p={1} t={t} onStep={onStep} full={full} />
      </div>
      {state.violated && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.violation')}
        </p>
      )}
      {state.idleBlocked !== null && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.idle', { n: state.idleBlocked, m: state.idleBlocked === 0 ? 1 : 0 })}
        </p>
      )}
      {state.stuck && (
        <p className="m-0 rounded-lg border border-err/50 bg-err/10 px-3 py-2 text-sm font-semibold text-err">
          {t('banner.stuck')}
        </p>
      )}
      <p className="m-0 text-xs text-muted">
        {t('banner.entered', { a: state.entered[0], b: state.entered[1] })}
      </p>
    </div>
  );
}

function ProcessCard({
  state,
  p,
  t,
  onStep,
  full,
}: {
  state: State;
  p: ProcId;
  t: T;
  onStep: (p: ProcId) => void;
  full: boolean;
}) {
  const prog = PROGRAMS[state.algo];
  const me = state.procs[p];
  const current = prog[me.pc]!;
  const spinning = procStatus(state, p) === 'spin';
  const critical = inCS(state, p);
  return (
    <section
      className="flex min-w-0 flex-col gap-2 rounded-lg border-2 p-3 transition-colors"
      style={{ borderColor: state.last === p ? procFill(p) : 'rgb(var(--border))' }}
      aria-label={t('proc.title', { n: p })}
    >
      <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
        <span
          className="rounded px-1.5 py-0.5 font-mono text-xs"
          style={{ background: procFill(p), color: procInk(p) }}
        >
          P{p}
        </span>
        <span
          className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
            critical ? 'border-warn/60 bg-warn/15 text-warn' : 'border-border text-muted'
          }`}
        >
          {t(`section.${current.section}` as StringKey)}
        </span>
        {spinning && <span className="text-[11px] font-medium text-err">{t('proc.spinning')}</span>}
      </p>
      <ol className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-[11px] leading-4">
        {prog.map((ins, i) => {
          const isNext = i === me.pc;
          return (
            <li
              key={i}
              aria-current={isNext ? 'step' : undefined}
              className={`flex items-start gap-2 rounded border px-2 py-1 ${
                isNext
                  ? ins.section === 'cs'
                    ? 'border-warn bg-warn/15 font-semibold'
                    : 'border-accent bg-accent/10 font-semibold'
                  : 'border-border'
              } ${ins.section === 'cs' || ins.section === 'rem' ? 'italic text-muted' : ''}`}
            >
              <span aria-hidden="true" className="w-3 shrink-0">
                {isNext ? '▶' : ''}
              </span>
              <span className="min-w-0 break-words">{ins.text(p)}</span>
            </li>
          );
        })}
      </ol>
      {state.algo.startsWith('bakery') && (
        <p className="m-0 text-xs text-muted">
          <InlineCode text="`t`" /> = <span className="font-mono text-text">{me.tmp}</span>
        </p>
      )}
      <button type="button" className="btn btn-primary" disabled={full} onClick={() => onStep(p)}>
        {t('proc.step', { n: p })}
      </button>
    </section>
  );
}
