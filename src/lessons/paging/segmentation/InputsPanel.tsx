import { useEffect, useId, useRef, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { NumberInput } from '@/components/NumberInput';
import {
  formatAccesses,
  LIMITS,
  MEMORY,
  normalize,
  parseAccesses,
  type Pid,
  type SegInput,
  type Segment,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: SegInput;
  onChange: (i: SegInput) => void;
  t: T;
}) {
  const aId = useId();
  const [text, setText] = useState(() => formatAccesses(normalize(input).accesses));
  // The panel edits the raw input: values keep what the user typed even when the engine has to
  // clamp them (a limit that no longer fits after the base moved comes back when the base is lowered).
  const eff = normalize(input);
  const formatted = formatAccesses(eff.accesses);
  useEffect(() => setText(formatted), [formatted]);
  // Shrinking a table and growing it again should bring the user's segments back, not defaults.
  const buffer = useRef<Record<Pid, Segment[]>>({ A: [], B: [] });
  for (const pid of ['A', 'B'] as Pid[])
    input[pid].forEach((s, i) => {
      buffer.current[pid][i] = s;
    });
  const commit = (next: SegInput) => onChange(next);
  const adjust = useAdjustNote(formatted);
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
        const table = input[pid];
        const setTable = (next: typeof table) => commit({ ...input, [pid]: next });
        const lenId = `${aId}-${pid}`;
        return (
          <fieldset key={pid} className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="label mb-1 p-0">{t('st.title', { pid })}</legend>
            <div className="flex items-center gap-2">
              <label htmlFor={lenId} className="text-xs text-muted">
                {t('in.len', { pid, min: 0, max: LIMITS.maxSegments })}
              </label>
              <NumberInput
                id={lenId}
                className="input w-16 text-center font-mono"
                value={table.length}
                min={0}
                max={LIMITS.maxSegments}
                onChange={(v) =>
                  setTable(
                    Array.from(
                      { length: v },
                      (_, i) =>
                        buffer.current[pid][i] ?? {
                          base: Math.min(i * 1000, MEMORY - 256),
                          limit: 256,
                        },
                    ),
                  )
                }
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {table.map((e, s) => (
                <div
                  key={s}
                  className="flex items-center gap-1 rounded border border-border px-1.5 py-1 text-xs"
                >
                  <span className="w-4 font-mono text-muted">{s}</span>
                  <NumberInput
                    aria-label={t('in.base', { pid, s })}
                    className="input w-20 px-1 text-center font-mono"
                    value={e.base}
                    min={0}
                    max={MEMORY - 1}
                    onChange={(v) =>
                      setTable(table.map((x, i) => (i === s ? { ...x, base: v } : x)))
                    }
                  />
                  <NumberInput
                    aria-label={t('in.limit', { pid, s })}
                    className="input w-20 px-1 text-center font-mono"
                    value={e.limit}
                    min={1}
                    max={MEMORY}
                    onChange={(v) =>
                      setTable(table.map((x, i) => (i === s ? { ...x, limit: v } : x)))
                    }
                  />
                  {eff[pid][s] && eff[pid][s]!.limit < e.limit && (
                    <span className="text-err" role="status">
                      {t('in.clamped', { n: eff[pid][s]!.limit })}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </fieldset>
        );
      })}
      <div className="flex flex-col gap-1">
        <label htmlFor={aId} className="text-xs text-muted">
          {t('in.accesses', { max: LIMITS.maxAccesses })}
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
