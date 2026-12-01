import { useEffect, useId, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { NumberInput } from '@/components/NumberInput';
import {
  LIMITS,
  minOffsetBits,
  normalize,
  pageCount,
  parseAddresses,
  type PagingInput,
} from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

// i18n-ok: the address list is typed into and read back from the input box, which parses commas
const asText = (a: readonly number[]) => a.join(', ');

export function InputsPanel({
  input,
  raw,
  onChange,
  t,
}: {
  input: PagingInput;
  /** The unnormalized input: page-table rows beyond the current size are kept here. */
  raw: PagingInput;
  onChange: (i: PagingInput) => void;
  t: T;
}) {
  const lId = useId();
  const oId = useId();
  const fId = useId();
  const aId = useId();
  const [text, setText] = useState(asText(input.addresses));
  useEffect(() => setText(asText(input.addresses)), [input.addresses]);
  // Edit the raw input so that shrinking and re-growing the table does not lose its rows.
  const commit = (patch: Partial<PagingInput>) => {
    const table = patch.table
      ? [...patch.table, ...raw.table.slice(patch.table.length)]
      : raw.table;
    onChange({ ...normalize({ ...input, ...patch }), table });
  };
  const pages = pageCount(input);
  const adjust = useAdjustNote(asText(input.addresses));
  const applyAddresses = () => {
    const addresses = parseAddresses(text);
    adjust.check(
      itemCount(text, /[\s,;]+/) !== addresses.length,
      asText(addresses),
      asText(normalize({ ...input, addresses }).addresses),
    );
    commit({ addresses });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={lId} className="text-xs text-muted">
            {t('in.logicalBits')}
          </label>
          <NumberInput
            id={lId}
            value={input.logicalBits}
            min={LIMITS.minLogicalBits}
            max={LIMITS.maxLogicalBits}
            onChange={(v) => commit({ logicalBits: v })}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={oId} className="text-xs text-muted">
            {t('in.offsetBits')}
          </label>
          <NumberInput
            id={oId}
            value={input.offsetBits}
            min={minOffsetBits(input.logicalBits)}
            max={input.logicalBits - 1}
            onChange={(v) => commit({ offsetBits: v })}
          />
        </div>
      </div>
      <p className="m-0 text-xs text-muted">
        {t('in.pageSize', { n: 2 ** input.offsetBits, p: pages })}
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor={fId} className="text-xs text-muted">
          {t('in.frames')}
        </label>
        <NumberInput
          id={fId}
          value={input.frames}
          min={1}
          max={LIMITS.maxFrames}
          onChange={(v) => commit({ frames: v })}
        />
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.table')}</legend>
        <div className="flex flex-wrap gap-2">
          {input.table.map((e, p) => (
            <div
              key={p}
              className="flex items-center gap-1 rounded border border-border px-1.5 py-1 text-xs"
            >
              <span className="w-5 font-mono text-muted">{p}</span>
              <input
                type="checkbox"
                aria-label={t('in.validCell', { p })}
                checked={e.valid}
                onChange={(ev) =>
                  commit({
                    table: input.table.map((x, i) =>
                      i === p ? { ...x, valid: ev.target.checked } : x,
                    ),
                  })
                }
              />
              <NumberInput
                aria-label={t('in.frameCell', { p })}
                className="input w-12 px-1 text-center font-mono"
                value={e.frame}
                min={0}
                max={input.frames - 1}
                onChange={(v) =>
                  commit({ table: input.table.map((x, i) => (i === p ? { ...x, frame: v } : x)) })
                }
              />
            </div>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-col gap-1">
        <label htmlFor={aId} className="text-xs text-muted">
          {t('in.addresses')}
        </label>
        <div className="flex gap-2">
          <input
            id={aId}
            className="input min-w-0 flex-1 font-mono"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onBlur={applyAddresses}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) applyAddresses();
            }}
          />
          <button type="button" className="btn" onClick={applyAddresses}>
            {t('in.apply')}
          </button>
        </div>
        {adjust.note}
      </div>
    </div>
  );
}
