import { useEffect, useId, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { NumberInput } from '@/components/NumberInput';
import {
  formatAccesses,
  LIMITS,
  normalize,
  parseAccesses,
  type Pid,
  type ProtectionInput,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: ProtectionInput;
  onChange: (i: ProtectionInput) => void;
  t: T;
}) {
  const aId = useId();
  const [text, setText] = useState(formatAccesses(input.accesses));
  useEffect(() => setText(formatAccesses(input.accesses)), [input.accesses]);
  const commit = (next: ProtectionInput) => onChange(normalize(next));
  const adjust = useAdjustNote(formatAccesses(input.accesses));
  const apply = () => {
    const accesses = parseAccesses(text);
    adjust.check(
      itemCount(text, /[,;\n]+/) !== accesses.length,
      formatAccesses(accesses),
      formatAccesses(normalize({ ...input, accesses }).accesses),
    );
    commit({ ...input, accesses });
  };

  return (
    <div className="flex flex-col gap-4">
      {(['A', 'B'] as Pid[]).map((pid) => {
        const proc = input[pid];
        const setProc = (next: typeof proc) => commit({ ...input, [pid]: next });
        const ptlrId = `${aId}-${pid}`;
        return (
          <fieldset key={pid} className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="label mb-1 p-0">{t('in.table', { pid })}</legend>
            <div className="flex items-center gap-2">
              <label htmlFor={ptlrId} className="text-xs text-muted">
                {t('in.ptlr', { pid })}
              </label>
              <NumberInput
                id={ptlrId}
                className="input w-16 text-center font-mono"
                value={proc.ptlr}
                min={0}
                max={LIMITS.maxPages}
                onChange={(v) => setProc({ ...proc, ptlr: v })}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {proc.table.slice(0, proc.ptlr).map((e, p) => (
                <div
                  key={p}
                  className="flex items-center gap-1 rounded border border-border px-1.5 py-1 text-xs"
                >
                  <span className="w-4 font-mono text-muted">{p}</span>
                  <label className="flex items-center gap-0.5 font-mono">
                    <input
                      type="checkbox"
                      aria-label={t('in.validCell', { pid, p })}
                      checked={e.valid}
                      onChange={(ev) =>
                        setProc({
                          ...proc,
                          table: proc.table.map((x, i) =>
                            i === p ? { ...x, valid: ev.target.checked } : x,
                          ),
                        })
                      }
                    />
                    v
                  </label>
                  {(['r', 'w', 'x'] as const).map((bit) => (
                    <label key={bit} className="flex items-center gap-0.5 font-mono">
                      <input
                        type="checkbox"
                        aria-label={t('in.permCell', { pid, p, bit })}
                        checked={e[bit]}
                        onChange={(ev) =>
                          setProc({
                            ...proc,
                            table: proc.table.map((x, i) =>
                              i === p ? { ...x, [bit]: ev.target.checked } : x,
                            ),
                          })
                        }
                      />
                      {bit}
                    </label>
                  ))}
                  <NumberInput
                    aria-label={t('in.frameCell', { pid, p })}
                    className="input w-12 px-1 text-center font-mono"
                    value={e.frame}
                    min={0}
                    max={LIMITS.frames - 1}
                    onChange={(v) =>
                      setProc({
                        ...proc,
                        table: proc.table.map((x, i) => (i === p ? { ...x, frame: v } : x)),
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-col gap-1">
        <label htmlFor={aId} className="text-xs text-muted">
          {t('in.accesses')}
        </label>
        <div className="flex gap-2">
          <input
            id={aId}
            className="input min-w-0 flex-1 font-mono"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={apply}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) apply();
            }}
          />
          <button type="button" className="btn" onClick={apply}>
            {t('in.apply')}
          </button>
        </div>
        {adjust.note}
      </div>
    </div>
  );
}
