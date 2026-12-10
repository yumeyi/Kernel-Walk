import { useState } from 'react';
import { PROC_IDS, type ProcId } from '@/system/components';
import { isProc, type PteView, type SystemState, type Tone, type VmRegion } from '@/system/engine';
import type { StringKey } from '@/system/strings';
import { useI18n } from '@/i18n/I18nProvider';
import { localizeNote, tidyFullWidth } from '@/system/notes';
import { componentName } from './names';
import { NoteText } from './NoteText';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const TONE: Record<Tone, string> = {
  muted: 'text-muted',
  ok: 'text-ok',
  warn: 'text-warn',
  accent: 'text-accent',
};
const RESIDENT_TONE: Record<VmRegion['resident'], string> = {
  yes: 'text-ok',
  partial: 'text-accent',
  no: 'text-muted',
  swapped: 'text-warn',
  cow: 'text-accent',
  shared: 'text-ok',
};
const BITS: (keyof PteView['bits'])[] = ['P', 'RW', 'US', 'A', 'D', 'NX'];
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Address space, page-table entry, TLB, cache lines, frames and stacks (detailed view). */
export function MemoryPanel({
  state,
  prev,
  selectedCpu,
  onSelectCpu,
  resetKey,
  t,
}: {
  state: SystemState;
  prev: SystemState | undefined;
  selectedCpu?: number | null;
  onSelectCpu?: (cpu: number | null) => void;
  resetKey?: string;
  t: T;
}) {
  const withVm = PROC_IDS.filter((id) => state.procs[id].status !== 'absent' && state.procs[id].vm);
  const focusTask = state.tasks[state.focus];
  const auto: ProcId | undefined =
    isProc(focusTask) && withVm.includes(focusTask) ? focusTask : withVm[0];
  const [manual, setManual] = useState<ProcId | null>(null);
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  let activeManual = manual;
  if (!Object.is(prevResetKey, resetKey)) {
    setPrevResetKey(resetKey);
    setManual(null);
    activeManual = null;
  }
  const effectiveManual = activeManual && withVm.includes(activeManual) ? activeManual : null;
  const shown = effectiveManual ?? auto;
  const [localCpu, setLocalCpu] = useState<number | null>(null);
  const manualCpu = selectedCpu !== undefined ? selectedCpu : localCpu;
  const setManualCpu = onSelectCpu ?? setLocalCpu;
  const n = manualCpu !== null && manualCpu < state.cores ? manualCpu : state.focus;
  const hot = (changed: boolean) => (changed ? 'bg-accent/10 font-semibold' : '');
  const { locale } = useI18n();
  const note = (v: string | number) => (typeof v === 'string' ? localizeNote(v, locale) : v);

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        {withVm.length > 1 && (
          <div
            className="mb-2 flex flex-wrap gap-1.5"
            role="group"
            aria-label={t('mem.procChoose')}
          >
            {([null, ...withVm] as const).map((id) => {
              const on = effectiveManual === id;
              return (
                <button
                  key={id ?? 'follow'}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setManual(id)}
                  className={`btn py-1 text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                >
                  {id === null
                    ? auto
                      ? t('mem.procFollow', { p: componentName(state, auto, t) })
                      : t('panel.process')
                    : componentName(state, id, t)}
                </button>
              );
            })}
          </div>
        )}
        {!shown ? (
          <p className="m-0 text-muted">{t('mem.vmNone')}</p>
        ) : (
          (() => {
            const prevVm = prev?.procs[shown].vm;
            const hadVm =
              prev !== undefined && prev.procs[shown].status !== 'absent' && prevVm !== undefined;
            return (
              <>
                <h2 className="mb-2 text-xs font-medium text-muted">
                  {tidyFullWidth(
                    t('mem.vm', { p: componentName(state, shown, t), pid: state.procs[shown].pid }),
                    locale,
                  )}
                </h2>
                <table className="w-full border-collapse text-left text-xs">
                  <tbody>
                    {state.procs[shown].vm!.map((r) => {
                      const was = prevVm?.find((p) => p.start === r.start && p.name === r.name);
                      const changed = hadVm && !same(was, r);
                      return (
                        <tr
                          key={`${r.start}-${r.name}`}
                          className={`border-b border-border/60 ${hot(changed)}`}
                        >
                          <td className="py-1 pr-2 font-mono">
                            {r.start}–{r.end}
                          </td>
                          <td className="py-1 pr-2 font-mono">{r.perm}</td>
                          <td className="py-1 pr-2 font-mono">
                            <NoteText text={r.name} />
                          </td>
                          <td className={`py-1 ${RESIDENT_TONE[r.resident]}`}>
                            {t(`vm.${r.resident}`)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            );
          })()
        )}
      </section>

      <section>
        {!state.pte ? (
          <p className="m-0 text-muted">{t('mem.pteNone')}</p>
        ) : (
          <>
            <h2 className="mb-2 text-xs font-medium text-muted">
              {tidyFullWidth(t('mem.pte', { va: note(state.pte.va) }), locale)}
            </h2>
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-muted">{t('mem.raw')}</dt>
              <dd
                className={`m-0 break-all font-mono text-xs ${hot(!same(prev?.pte?.raw, state.pte.raw))}`}
              >
                <NoteText text={state.pte.raw} />
              </dd>
              <dt className="text-muted">{t('mem.pfn')}</dt>
              <dd className="m-0 font-mono text-xs">{state.pte.pfn}</dd>
            </dl>
            <ul className="m-0 mt-2 flex list-none flex-wrap gap-1.5 p-0">
              {BITS.map((b) => {
                const on = state.pte!.bits[b];
                const flipped =
                  prev?.pte && prev.pte.va === state.pte!.va && prev.pte.bits[b] !== on;
                return (
                  <li
                    key={b}
                    className={`rounded border px-1.5 py-0.5 text-xs ${
                      on ? 'border-accent text-accent' : 'border-border text-muted line-through'
                    } ${flipped ? 'ring-2 ring-accent/40' : ''}`}
                    title={t(`mem.bit.${b}`)}
                  >
                    <span className="font-mono font-semibold">{b}</span> {t(`mem.bit.${b}`)}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section>
        {state.cores > 1 && (
          <div role="group" aria-label={t('mem.cpuChoose')} className="mb-2 flex flex-wrap gap-1.5">
            {[null, 0, 1].map((c) => {
              const on = manualCpu === c;
              return (
                <button
                  key={String(c)}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setManualCpu(c)}
                  className={`btn py-1 text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                >
                  {c === null ? t('cpu.follow', { n: state.focus }) : `CPU ${c}`}
                </button>
              );
            })}
          </div>
        )}
        <h2 className="mb-1 text-xs font-medium text-muted">{t('mem.tlb', { n })}</h2>
        {state.tlb[n]!.length === 0 ? (
          <p className="m-0 text-muted">{t('mem.none')}</p>
        ) : (
          <>
            <p className="m-0 mb-1 text-xs text-muted">{t('mem.tlbHead')}</p>
            <ul className="m-0 flex list-none flex-col p-0 font-mono text-xs">
              {state.tlb[n]!.map((e) => {
                const isNew = !prev?.tlb[n]?.some((p) => same(p, e));
                return (
                  <li
                    key={`${e.vpn}-${e.pcid}-${e.pfn}`}
                    className={`rounded px-1 py-0.5 ${hot(!!prev && isNew)}`}
                  >
                    {e.vpn} → {e.pfn} · PCID {e.pcid}
                    {' · '}
                    <span className="text-muted">
                      <NoteText text={e.what} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xs font-medium text-muted">{t('mem.cache', { n })}</h2>
        {state.cache[n]!.length === 0 ? (
          <p className="m-0 text-muted">{t('mem.none')}</p>
        ) : (
          <>
            <ul className="m-0 flex list-none flex-col p-0 font-mono text-xs">
              {state.cache[n]!.map((l) => {
                const isNew = !prev?.cache[n]?.some((p) => same(p, l));
                return (
                  <li key={l.addr} className={`rounded px-1 py-0.5 ${hot(!!prev && isNew)}`}>
                    <span className="mr-1 inline-block w-4 rounded bg-surface-2 text-center font-semibold">
                      {l.state}
                    </span>
                    {l.addr}
                    {' · '}
                    <span className="text-muted">
                      <NoteText text={l.what} />
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="m-0 mt-1 text-xs text-muted">{t('mem.mesi')}</p>
          </>
        )}
      </section>

      <section>
        <h2 className="label mb-1">{t('mem.frames')}</h2>
        {state.frames.length === 0 ? (
          <p className="m-0 text-muted">{t('mem.none')}</p>
        ) : (
          <ul className="m-0 flex list-none flex-col p-0 text-xs">
            {state.frames.map((f) => {
              const was = prev?.frames.find((p) => p.pfn === f.pfn);
              return (
                <li
                  key={f.pfn}
                  className={`flex gap-2 rounded px-1 py-0.5 ${hot(!!prev && !same(was, f))}`}
                >
                  <span className="w-28 shrink-0 font-mono">{f.pfn}</span>
                  <span className={TONE[f.tone]}>
                    {tidyFullWidth(
                      t(
                        f.use,
                        Object.fromEntries(
                          Object.entries(f.params ?? {}).map(([k, v]) => [k, note(v)]),
                        ),
                      ),
                      locale,
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section>
        <h2 className="label mb-1">{t('mem.stacks')}</h2>
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-xs">
          {state.cpus.map((c, i) => {
            const task = state.tasks[i];
            return c.mode === 'user' && isProc(task) ? (
              <li key={`u${i}`}>
                {tidyFullWidth(
                  t('mem.userSp', { p: componentName(state, task, t), sp: state.regs[i]!.rsp }),
                  locale,
                )}
              </li>
            ) : null;
          })}
          {PROC_IDS.filter((id) => state.ptRegs[id]).map((id) => {
            const r = state.ptRegs[id]!;
            return (
              <li key={id} className="break-all">
                {tidyFullWidth(
                  t('mem.ptregs', {
                    p: componentName(state, id, t),
                    rip: r.rip,
                    rsp: r.rsp,
                    fl: r.rflags,
                  }),
                  locale,
                )}
              </li>
            );
          })}
          {PROC_IDS.every((id) => !state.ptRegs[id]) && (
            <li className="text-muted">{t('mem.ptregsNone')}</li>
          )}
        </ul>
      </section>
      <p className="m-0 text-xs text-muted">{t('mem.note')}</p>
    </div>
  );
}
