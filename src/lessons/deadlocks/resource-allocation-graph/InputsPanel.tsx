import { useId } from 'react';
import { NumberInput } from '@/components/NumberInput';
import { LIMITS, normalize, pName, rName, type Graph } from './engine';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;
const CELL = 'input w-12 px-1 text-center font-mono';

const resize = (g: Graph, n: number, m: number): Graph => {
  const row = (r: number[] | undefined) => Array.from({ length: m }, (_, j) => r?.[j] ?? 0);
  return normalize({
    instances: Array.from({ length: m }, (_, j) => g.instances[j] ?? 1),
    processes: n,
    request: Array.from({ length: n }, (_, i) => row(g.request[i])),
    assign: Array.from({ length: n }, (_, i) => row(g.assign[i])),
  });
};

export function InputsPanel({
  graph,
  onChange,
  t,
}: {
  graph: Graph;
  onChange: (g: Graph) => void;
  t: T;
}) {
  const nId = useId();
  const mId = useId();
  const n = graph.processes;
  const m = graph.instances.length;
  const setMatrix = (field: 'request' | 'assign', p: number, r: number, v: number) =>
    onChange(
      normalize({
        ...graph,
        [field]: graph[field].map((row, i) =>
          i === p ? row.map((x, j) => (j === r ? v : x)) : row,
        ),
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
            onChange={(v) => onChange(resize(graph, v, m))}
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
            onChange={(v) => onChange(resize(graph, n, v))}
          />
        </div>
      </div>
      <fieldset className="m-0 border-0 p-0">
        <legend className="label mb-1 p-0">{t('in.counts')}</legend>
        <div className="flex flex-wrap gap-2">
          {graph.instances.map((inst, r) => (
            <label key={r} className="flex items-center gap-1 text-xs">
              <span className="font-mono text-muted">{rName(r)}</span>
              <NumberInput
                aria-label={t('in.instances', { r: rName(r) })}
                className={CELL}
                value={inst}
                min={1}
                max={LIMITS.maxInstances}
                onChange={(v) =>
                  onChange(
                    normalize({
                      ...graph,
                      instances: graph.instances.map((x, j) => (j === r ? v : x)),
                    }),
                  )
                }
              />
            </label>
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
                {graph.instances.map((_, r) => (
                  <th key={`h${r}`} className="font-medium">
                    {t('in.holds', { r: rName(r) })}
                  </th>
                ))}
                {graph.instances.map((_, r) => (
                  <th key={`w${r}`} className="font-medium">
                    {t('in.wants', { r: rName(r) })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: n }, (_, p) => (
                <tr key={p}>
                  <th scope="row" className="pr-1 text-left font-mono font-medium">
                    {pName(p)}
                  </th>
                  {graph.instances.map((_, r) => (
                    <td key={`h${r}`} className="p-0.5">
                      <NumberInput
                        aria-label={t('in.holdCell', { p: pName(p), r: rName(r) })}
                        className={CELL}
                        value={graph.assign[p]![r]!}
                        min={0}
                        max={LIMITS.maxEdgeCount}
                        onChange={(v) => setMatrix('assign', p, r, v)}
                      />
                    </td>
                  ))}
                  {graph.instances.map((_, r) => (
                    <td key={`w${r}`} className="p-0.5">
                      <NumberInput
                        aria-label={t('in.wantCell', { p: pName(p), r: rName(r) })}
                        className={CELL}
                        value={graph.request[p]![r]!}
                        min={0}
                        max={LIMITS.maxEdgeCount}
                        onChange={(v) => setMatrix('request', p, r, v)}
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
