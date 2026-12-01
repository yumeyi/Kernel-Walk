import { useId } from 'react';
import { NumberInput } from '@/components/NumberInput';
import { LIMITS, normalize, RESOURCE_NAMES, type DetInput } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const CELL = 'input w-12 px-1 text-center font-mono';

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: DetInput;
  onChange: (i: DetInput) => void;
  t: T;
}) {
  const nId = useId();
  const mId = useId();
  const n = input.allocation.length;
  const m = input.available.length;
  // normalize() pads or trims every matrix to the new size and clamps the values.
  const resize = (nn: number, mm: number) =>
    onChange(
      normalize({
        allocation: Array.from({ length: nn }, (_, i) => input.allocation[i] ?? []).map((r) =>
          Array.from({ length: mm }, (_, j) => r[j] ?? 0),
        ),
        request: Array.from({ length: nn }, (_, i) => input.request[i] ?? []).map((r) =>
          Array.from({ length: mm }, (_, j) => r[j] ?? 0),
        ),
        available: Array.from({ length: mm }, (_, j) => input.available[j] ?? 0),
      }),
    );
  const setCell = (field: 'allocation' | 'request', i: number, j: number, v: number) =>
    onChange(
      normalize({
        ...input,
        [field]: input[field].map((r, k) => (k === i ? r.map((x, l) => (l === j ? v : x)) : r)),
      }),
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <label htmlFor={nId} className="text-xs text-muted">
            {t('in.processes')}
          </label>
          <NumberInput
            id={nId}
            value={n}
            min={1}
            max={LIMITS.maxProcesses}
            onChange={(v) => resize(v, m)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={mId} className="text-xs text-muted">
            {t('in.resources')}
          </label>
          <NumberInput
            id={mId}
            value={m}
            min={1}
            max={LIMITS.maxResources}
            onChange={(v) => resize(n, v)}
          />
        </div>
      </div>

      <fieldset className="m-0 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.available')}</legend>
        <div className="flex gap-1">
          {input.available.map((v, j) => (
            <NumberInput
              key={j}
              aria-label={t('in.availCell', { r: RESOURCE_NAMES[j]! })}
              className={CELL}
              value={v}
              min={0}
              max={LIMITS.maxValue}
              onChange={(x) =>
                onChange(
                  normalize({
                    ...input,
                    available: input.available.map((a, k) => (k === j ? x : a)),
                  }),
                )
              }
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="m-0 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.matrix')}</legend>
        <div className="overflow-x-auto">
          <table className="border-collapse text-xs">
            <thead>
              <tr className="text-muted">
                <th />
                {Array.from({ length: m }, (_, j) => (
                  <th key={`a${j}`} className="font-medium">
                    {t('in.allocShort')} {RESOURCE_NAMES[j]}
                  </th>
                ))}
                {Array.from({ length: m }, (_, j) => (
                  <th key={`r${j}`} className="font-medium">
                    {t('in.reqShort')} {RESOURCE_NAMES[j]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {input.allocation.map((row, i) => (
                <tr key={i}>
                  <th scope="row" className="pr-1 text-left font-mono font-medium">
                    P{i}
                  </th>
                  {row.map((v, j) => (
                    <td key={`a${j}`} className="p-0.5">
                      <NumberInput
                        aria-label={t('in.alloc', { p: `P${i}`, r: RESOURCE_NAMES[j]! })}
                        className={CELL}
                        value={v}
                        min={0}
                        max={LIMITS.maxValue}
                        onChange={(x) => setCell('allocation', i, j, x)}
                      />
                    </td>
                  ))}
                  {input.request[i]!.map((v, j) => (
                    <td key={`r${j}`} className="p-0.5">
                      <NumberInput
                        aria-label={t('in.reqCell', { p: `P${i}`, r: RESOURCE_NAMES[j]! })}
                        className={CELL}
                        value={v}
                        min={0}
                        max={LIMITS.maxValue}
                        onChange={(x) => setCell('request', i, j, x)}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 mt-1 text-xs text-muted">{t('in.hint')}</p>
      </fieldset>
    </div>
  );
}
