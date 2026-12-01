import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { procFill } from '@/components/procColor';
import { usePunctuation } from '@/i18n/I18nProvider';
import { REG_KEYS, type Regs, type ScenarioId, type State } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function RegList({ regs, prev, t }: { regs: Regs | null; prev?: Regs | null; t: T }) {
  if (!regs) return <p className="m-0 text-xs text-muted">{t('pcb.none')}</p>;
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 font-mono text-xs">
      {REG_KEYS.map((k) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="m-0">
            <span className={delta(prev !== undefined && prev?.[k] !== regs[k])}>{regs[k]}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function Stage({
  state,
  prev,
  scenario,
  t,
}: {
  state: State;
  /** The previous step's state, to outline the registers this step saved or loaded. */
  prev?: State;
  scenario: ScenarioId;
  t: T;
}) {
  const names =
    scenario === 'thread' ? (['proc.t1', 'proc.t2'] as const) : (['proc.p1', 'proc.p2'] as const);
  const { withColon } = usePunctuation();
  const ch = (pick: (s: State) => unknown) => delta(changed(prev, state, pick));
  // Which PCB this step wrote (save) or the CPU was loaded from (load), to draw the data movement.
  const savedTo = ([0, 1] as const).find(
    (i) => state.phase === 'save' && changed(prev, state, (s) => JSON.stringify(s.pcb[i])),
  );
  const blockKey = scenario === 'thread' ? 'tcb.title' : 'pcb.title';
  const loadedFrom =
    state.phase === 'load' && changed(prev, state, (s) => s.cpu.pc)
      ? ([0, 1] as const).find((i) => prev?.pcb[i]?.pc === state.cpu.pc)
      : undefined;
  const move =
    savedTo !== undefined
      ? t('move.save', { pcb: t(blockKey, { who: t(names[savedTo]) }) })
      : loadedFrom !== undefined
        ? t('move.load', { pcb: t(blockKey, { who: t(names[loadedFrom]) }) })
        : null;
  const linked = savedTo ?? loadedFrom;
  return (
    <div className="grid gap-3 text-sm md:grid-cols-3">
      <p
        className={`m-0 rounded-md border px-2 py-1 text-xs md:col-span-3 ${move ? 'border-accent bg-accent/10 font-semibold' : 'border-dashed border-border text-muted'}`}
      >
        {move ?? '\u00a0'}
      </p>
      <section
        aria-label={t('cpu.title')}
        className={`rounded-lg border-2 px-3 py-2 ${state.kernel ? 'border-err' : 'border-ok'}`}
      >
        <h3 className="label m-0 mb-1">{t('cpu.title')}</h3>
        <p className="m-0 text-xs font-semibold">
          <span className={ch((s) => s.kernel)}>
            {t(state.kernel ? 'cpu.mode.kernel' : 'cpu.mode.user')}
          </span>
        </p>
        <p className="m-0 mb-1 text-xs">
          <span className={ch((s) => s.on)}>
            {state.on === null ? t('cpu.none') : t('cpu.on', { who: t(names[state.on]) })}
          </span>
        </p>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 font-mono text-xs">
          {REG_KEYS.map((k) => (
            <div key={k} className="contents">
              <dt className="text-muted" title={t(`reg.${k}` as StringKey)}>
                {k}
              </dt>
              <dd className="m-0">
                <span className={ch((s) => s.cpu[k])}>{state.cpu[k]}</span>
              </dd>
            </div>
          ))}
        </dl>
        {/* S-processes-02: in kernel mode the CPU is not executing the user pc shown above */}
        {state.kernel && <p className="m-0 mt-1 text-[11px] text-muted">{t('cpu.userCtx')}</p>}
      </section>
      {([0, 1] as const).map((i) => (
        <section
          key={i}
          aria-label={t(blockKey, { who: t(names[i]) })}
          className={`rounded-lg border-2 bg-surface px-3 py-2 ${linked === i ? 'ring-2 ring-accent ring-offset-2 ring-offset-surface' : ''}`}
          style={{ borderColor: procFill(i) }}
        >
          <h3 className="label m-0 mb-1">{t(blockKey, { who: t(names[i]) })}</h3>
          <p className="m-0 text-xs">
            {withColon(t('pcb.state'))}
            <strong className={ch((s) => s.state[i])}>
              {t(`pstate.${state.state[i]}` as StringKey)}
            </strong>
          </p>
          <p className="m-0 mb-1 text-[11px] text-muted">{t('pcb.saved')}</p>
          <RegList regs={state.pcb[i]} prev={prev?.pcb[i]} t={t} />
        </section>
      ))}
      <div className="md:col-span-3">
        <DeltaLegend />
      </div>
      <p className="m-0 text-xs md:col-span-3">
        {withColon(t('stat.overhead'))}
        <strong className="font-mono">{state.overheadUs.toFixed(1)} µs</strong> ·{' '}
        {withColon(t('stat.tlb'))}
        <strong>{t(state.tlbFlushed ? 'tlb.flushed' : 'tlb.kept')}</strong>
      </p>
    </div>
  );
}
