import { changed, delta } from '@/components/delta';
import { DeltaLegend } from '@/components/DeltaLegend';
import { DEVICES, VECTORS, type IntState, type IrqState } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const IRQ_STYLE: Record<IrqState, string> = {
  idle: 'bg-surface-2 text-muted',
  asserted: 'bg-warn/20 text-warn font-semibold',
  pending: 'bg-err/15 text-err font-semibold',
  'in-service': 'bg-ok/15 text-ok font-semibold',
};

const LAMP: Record<IrqState, string> = {
  idle: 'bg-border',
  asserted: 'bg-warn animate-pulse',
  pending: 'bg-err',
  'in-service': 'bg-ok',
};

/** Placeholder for the saved PC, so only the address (not the translated words) is monospace. */
const PC_SLOT = '\u0000';
function StackFrame({ text, pc }: { text: string; pc: string }) {
  const [before, after = ''] = text.split(PC_SLOT);
  return (
    <>
      {before}
      <span className="font-mono">{pc}</span>
      {after}
    </>
  );
}

export function Stage({ state, prev, t }: { state: IntState; prev?: IntState; t: T }) {
  const kernel = state.mode === 'kernel';
  const ch = (pick: (s: IntState) => unknown) => delta(changed(prev, state, pick));
  const pushed = prev !== undefined && state.stack.length > prev.stack.length;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {/* CPU */}
      <section
        className={`rounded-lg border-2 p-3 ${kernel ? 'border-accent' : 'border-border'}`}
        aria-label={t('cpu.title')}
      >
        <p className="label mb-2">{t('cpu.title')}</p>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted">{t('cpu.mode')}</dt>
          <dd className="m-0">
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${kernel ? 'bg-accent text-white dark:text-bg' : 'bg-ok/20 text-ok'} ${ch((s) => s.mode)}`}
            >
              {kernel ? t('cpu.kernel') : t('cpu.user')}
            </span>
          </dd>
          <dt className="text-muted">{t('cpu.running')}</dt>
          <dd className="m-0 font-medium">
            <span className={ch((s) => s.context)}>
              {/* before dispatch the CPU is in the shared entry stub, not yet in the handler */}
              {state.pc === 'common_entry'
                ? t('ctx.entry', { h: t(`ctx.${state.context}` as StringKey) })
                : t(`ctx.${state.context}` as StringKey)}
            </span>
            {state.terminated && state.context !== 'other-process' && (
              <span className="ml-2 text-xs text-err">{t('terminated')}</span>
            )}
          </dd>
          <dt className="text-muted">{t('cpu.pc')}</dt>
          <dd className="m-0 font-mono text-xs">
            <span className={ch((s) => s.pc)}>{state.pc}</span>
          </dd>
          <dt className="text-muted">{t('cpu.ipl')}</dt>
          <dd className="m-0 font-mono">
            <span className={ch((s) => s.ipl)}>{state.ipl}</span>
          </dd>
          <dt className="text-muted">{t('cpu.eax')}</dt>
          <dd className="m-0 font-mono">
            <span className={ch((s) => s.eax)}>{state.eax}</span>
          </dd>
        </dl>
      </section>

      {/* Devices */}
      <section className="rounded-lg border border-border p-3" aria-label={t('dev.title')}>
        <p className="label mb-2">{t('dev.title')}</p>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {DEVICES.map((d) => {
            const st = state.irq[d.id];
            return (
              <li key={d.id} className="flex items-center gap-2 text-sm">
                <span className={`h-3 w-3 shrink-0 rounded-full ${LAMP[st]}`} aria-hidden="true" />
                <span className="w-20 font-medium">{t(`dev.${d.id}` as StringKey)}</span>
                <span className="text-xs text-muted">
                  {t('dev.prio', { p: d.priority, irq: d.irq })}
                </span>
                <span
                  className={`ml-auto rounded px-1.5 py-0.5 text-[11px] ${IRQ_STYLE[st]} ${ch((s) => s.irq[d.id])}`}
                >
                  {t(`irq.${st}` as StringKey)}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Vector table */}
      <section className="rounded-lg border border-border p-3" aria-label={t('idt.title')}>
        <p className="label mb-2">{t('idt.title')}</p>
        <table className="w-full border-collapse font-mono text-xs">
          <tbody>
            {VECTORS.map((v) => {
              const on = state.vector === v.vector;
              return (
                <tr
                  key={v.vector}
                  className={`transition-colors ${on ? 'bg-accent/20 font-semibold' : ''}`}
                  aria-current={on ? 'true' : undefined}
                >
                  <td
                    className={`w-10 border-l-[3px] py-1 pl-2 text-right ${on ? 'border-accent' : 'border-transparent'}`}
                  >
                    {v.vector}
                  </td>
                  <td className="px-2 py-1">{v.handler}</td>
                  <td className="py-1 pr-1 text-right font-sans text-[11px] text-muted">
                    {t(`idt.${v.kind}` as StringKey)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      {/* Kernel stack */}
      <section className="rounded-lg border border-border p-3" aria-label={t('stack.title')}>
        <p className="label mb-2">{t('stack.title')}</p>
        {state.stack.length === 0 ? (
          <p className="m-0 text-sm text-muted">{t('stack.empty')}</p>
        ) : (
          <ol className="m-0 flex list-none flex-col-reverse gap-1 p-0">
            {state.stack.map((f, i) => (
              <li
                key={i}
                className={`rounded border border-border bg-surface-2 px-2 py-1 text-[11px] ${delta(pushed && i === state.stack.length - 1)}`}
              >
                <StackFrame
                  text={t('stack.frame', {
                    ctx: t(`ctx.${f.context}` as StringKey),
                    pc: PC_SLOT,
                    mode: f.mode === 'user' ? t('cpu.user') : t('cpu.kernel'),
                    ipl: f.ipl,
                  })}
                  pc={f.pc}
                />
              </li>
            ))}
          </ol>
        )}
      </section>
      <div className="sm:col-span-2">
        <DeltaLegend />
      </div>
    </div>
  );
}
