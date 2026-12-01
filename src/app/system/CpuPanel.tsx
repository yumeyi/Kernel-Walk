import { useState } from 'react';
import { CodePanel } from '@/components/CodePanel';
import { REG_NAMES, type CpuMode, type SystemState } from '@/system/engine';
import { LISTINGS } from '@/system/listings';
import type { StringKey } from '@/system/strings';
import { regValue } from '@/system/diff';
import { cr3Of } from './names';
import { NoteText } from './NoteText';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

const CPL: Record<CpuMode, StringKey> = {
  off: 'cpl.none',
  firmware: 'cpl.firmware',
  user: 'cpl.3',
  kernel: 'cpl.0',
  idle: 'cpl.0',
  guest: 'cpl.guest',
};

/**
 * The CS row. Firmware starts at the reset vector in real mode, then switches to 64-bit long mode
 * with its own identity-mapped page tables (CR3 set) for the rest of UEFI and the boot loader.
 */
function cplKey(state: SystemState, n: number): StringKey {
  const mode = state.cpus[n]!.mode;
  if (mode === 'firmware' && !state.regs[n]?.cr3) return 'cpl.reset';
  return CPL[mode];
}

/** Registers, the code being executed and the call stack of one CPU (detailed view). */
export function CpuPanel({
  state,
  prev,
  selectedCpu,
  onSelectCpu,
  t,
}: {
  state: SystemState;
  prev: SystemState | undefined;
  selectedCpu?: number | null;
  onSelectCpu?: (cpu: number | null) => void;
  t: T;
}) {
  const [localManual, setLocalManual] = useState<number | null>(null);
  const manual = selectedCpu !== undefined ? selectedCpu : localManual;
  const setManual = onSelectCpu ?? setLocalManual;
  const n = manual !== null && manual < state.cores ? manual : state.focus;
  const cpu = state.cpus[n]!;
  const regs = state.regs[n]!;
  const before = prev?.regs[n];

  const rows: { name: string; value: string; was?: string; key: StringKey }[] = [
    ...REG_NAMES.map((r) => ({
      name: r.toUpperCase(),
      value: regs[r],
      was: before?.[r],
      key: `reg.${r}` as StringKey,
    })),
    {
      name: 'CS',
      value: t(cplKey(state, n)),
      was: prev ? t(cplKey(prev, n)) : undefined,
      key: 'reg.cs',
    },
    { name: 'CR3', value: cr3Of(state, n), was: prev ? cr3Of(prev, n) : undefined, key: 'reg.cr3' },
  ];

  return (
    <div className="flex flex-col gap-5 text-sm">
      {state.cores > 1 && (
        <div role="group" aria-label={t('cpu.choose')} className="flex flex-wrap gap-1.5">
          {[null, 0, 1].map((c) => {
            const on = manual === c;
            return (
              <button
                key={String(c)}
                type="button"
                aria-pressed={on}
                onClick={() => setManual(c)}
                className={`btn py-1 text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
              >
                {c === null ? t('cpu.follow', { n: state.focus }) : `CPU ${c}`}
              </button>
            );
          })}
        </div>
      )}
      <p className="m-0">
        <span className="font-semibold">CPU {n}</span>
        <span className="text-muted">
          {' · '}
          {t(`mode.${cpu.mode}`)} · {t(cpu.running)}
        </span>
      </p>

      <section>
        <h2 className="label mb-2">{t('cpu.regs')}</h2>
        <table className="w-full border-collapse text-left">
          <tbody>
            {rows.map((r) => {
              const changed = r.was !== undefined && regValue(r.was) !== regValue(r.value);
              return (
                <tr key={r.name} className="border-b border-border/60 align-top">
                  <th scope="row" className="py-1 pr-2 font-mono text-xs font-semibold">
                    {r.name}
                  </th>
                  <td className="py-1 pr-2">
                    <span
                      className={`block break-all font-mono text-xs ${changed ? 'font-semibold text-accent' : ''}`}
                    >
                      <NoteText text={r.value} />
                    </span>
                    {changed && (
                      <span className="block break-all font-mono text-[11px] text-muted line-through">
                        <NoteText text={r.was!} />
                      </span>
                    )}
                  </td>
                  <td className="py-1 text-xs text-muted">{t(r.key)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section>
        <h2 className="label mb-2">{t('cpu.code')}</h2>
        {state.code[n]!.length === 0 ? (
          <p className="m-0 text-muted">{t('cpu.noCode')}</p>
        ) : (
          <div className="flex flex-col gap-3">
            {state.code[n]!.map((ref, i) => {
              const l = LISTINGS[ref.listing];
              return (
                <CodePanel
                  key={`${ref.listing}-${i}`}
                  code={l.code}
                  active={ref.marks}
                  title={l.title}
                  lang={l.lang}
                />
              );
            })}
          </div>
        )}
      </section>

      <section>
        <h2 className="label mb-2">{t('cpu.stack')}</h2>
        {state.stack[n]!.length === 0 ? (
          <p className="m-0 text-muted">{t('cpu.noCode')}</p>
        ) : (
          <ol className="m-0 flex list-none flex-col p-0 font-mono text-xs">
            {state.stack[n]!.map((f, i) => (
              <li
                key={`${f}-${i}`}
                className={`border-l-2 py-0.5 pl-2 ${i === 0 ? 'border-accent font-semibold text-accent' : 'border-border text-muted'}`}
              >
                {f}
              </li>
            ))}
          </ol>
        )}
      </section>
      <p className="m-0 text-xs text-muted">{t('cpu.note')}</p>
    </div>
  );
}
