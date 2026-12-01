import { useId } from 'react';
import { NumberInput } from '@/components/NumberInput';
import { LIMITS, normalize, RESOURCE_NAMES, type BankerInput } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const CELL = 'input w-12 px-1 text-center font-mono';

const resize = (input: BankerInput, n: number, m: number): BankerInput => {
  const row = (r: number[] | undefined) => Array.from({ length: m }, (_, j) => r?.[j] ?? 0);
  return normalize({
    allocation: Array.from({ length: n }, (_, i) => row(input.allocation[i])),
    max: Array.from({ length: n }, (_, i) => row(input.max[i])),
    available: row(input.available),
    request: input.request
      ? { process: Math.min(input.request.process, n - 1), amount: row(input.request.amount) }
      : null,
  });
};

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: BankerInput;
  onChange: (i: BankerInput) => void;
  t: T;
}) {
  const nId = useId();
  const mId = useId();
  const procId = useId();
  const n = input.allocation.length;
  const m = input.available.length;
  const setCell = (field: 'allocation' | 'max', i: number, j: number, v: number) =>
    onChange(
      normalize({
        ...input,
        [field]: input[field].map((r, k) => (k === i ? r.map((x, l) => (l === j ? v : x)) : r)),
      }),
    );
  const req = input.request;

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
            onChange={(v) => onChange(resize(input, v, m))}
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
            onChange={(v) => onChange(resize(input, n, v))}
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
                  <th key={`m${j}`} className="font-medium">
                    {t('in.maxShort')} {RESOURCE_NAMES[j]}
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
                  {input.max[i]!.map((v, j) => (
                    <td key={`m${j}`} className="p-0.5">
                      <NumberInput
                        aria-label={t('in.maxCell', { p: `P${i}`, r: RESOURCE_NAMES[j]! })}
                        className={CELL}
                        value={v}
                        min={0}
                        max={LIMITS.maxValue}
                        onChange={(x) => setCell('max', i, j, x)}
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

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.request')}</legend>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={req !== null}
            onChange={(e) =>
              onChange({
                ...input,
                request: e.target.checked
                  ? { process: 0, amount: new Array<number>(m).fill(0) }
                  : null,
              })
            }
          />
          {t('in.requestOn')}
        </label>
        {req && (
          <>
            <div className="flex items-center gap-2">
              <label htmlFor={procId} className="text-xs text-muted">
                {t('in.process')}
              </label>
              <select
                id={procId}
                className="input w-20"
                value={req.process}
                onChange={(e) =>
                  onChange({ ...input, request: { ...req, process: Number(e.target.value) } })
                }
              >
                {Array.from({ length: n }, (_, i) => (
                  <option key={i} value={i}>
                    P{i}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-1">
              {req.amount.map((v, j) => (
                <NumberInput
                  key={j}
                  aria-label={t('in.reqCell', { r: RESOURCE_NAMES[j]! })}
                  className={CELL}
                  value={v}
                  min={0}
                  max={LIMITS.maxValue}
                  onChange={(x) =>
                    onChange({
                      ...input,
                      request: { ...req, amount: req.amount.map((a, k) => (k === j ? x : a)) },
                    })
                  }
                />
              ))}
            </div>
          </>
        )}
      </fieldset>
    </div>
  );
}
