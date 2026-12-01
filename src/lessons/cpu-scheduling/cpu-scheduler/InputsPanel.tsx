import { useId } from 'react';
import { Icon } from '@/components/Icon';
import { NumberInput } from '@/components/NumberInput';
import { createRng } from '@/engine/rng';
import { usesPriority, type ProcessSpec, type SchedulerInput } from './engine';
import { LIMITS } from './presets';
import type { StringKey } from './strings';

type T = (key: StringKey, params?: Record<string, string | number>) => string;

function NumberField({
  label,
  value,
  range,
  onChange,
}: {
  label: string;
  value: number;
  range: readonly [number, number];
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {label}
      </label>
      <NumberInput id={id} value={value} min={range[0]} max={range[1]} onChange={onChange} />
    </div>
  );
}

const renumber = (ps: ProcessSpec[]) => ps.map((p, i) => ({ ...p, id: `P${i + 1}` }));

export function InputsPanel({
  input,
  onChange,
  t,
}: {
  input: SchedulerInput;
  onChange: (i: SchedulerInput) => void;
  t: T;
}) {
  const { config, processes } = input;
  const alg = config.algorithm;
  const setConfig = (patch: Partial<SchedulerInput['config']>) =>
    onChange({ ...input, config: { ...config, ...patch } });
  const setProc = (i: number, patch: Partial<ProcessSpec>) =>
    onChange({ ...input, processes: processes.map((p, k) => (k === i ? { ...p, ...patch } : p)) });

  const randomize = () => {
    const rng = createRng(Math.floor(Math.random() * 2 ** 31));
    const n = rng.int(3, 6);
    const ps: ProcessSpec[] = Array.from({ length: n }, (_, i) => ({
      id: `P${i + 1}`,
      arrival: i === 0 ? 0 : rng.int(0, 10),
      burst: rng.int(1, 10),
      priority: rng.int(0, 5),
      queue: rng.int(0, 1),
    }));
    onChange({ ...input, processes: ps });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-2">
        {(alg === 'rr' || alg === 'mlq') && (
          <NumberField
            label={t('in.quantum')}
            value={config.quantum}
            range={LIMITS.quantum}
            onChange={(v) => setConfig({ quantum: v })}
          />
        )}
        {alg === 'mlfq' && (
          <>
            <NumberField
              label={t('in.mlfqQ0')}
              value={config.mlfqQuanta[0]}
              range={LIMITS.quantum}
              onChange={(v) => setConfig({ mlfqQuanta: [v, config.mlfqQuanta[1]] })}
            />
            <NumberField
              label={t('in.mlfqQ1')}
              value={config.mlfqQuanta[1]}
              range={LIMITS.quantum}
              onChange={(v) => setConfig({ mlfqQuanta: [config.mlfqQuanta[0], v] })}
            />
          </>
        )}
        {usesPriority(alg) && (
          <NumberField
            label={t('in.aging')}
            value={config.aging}
            range={LIMITS.aging}
            onChange={(v) => setConfig({ aging: v })}
          />
        )}
        <NumberField
          label={t('in.contextSwitch')}
          value={config.contextSwitch}
          range={LIMITS.cs}
          onChange={(v) => setConfig({ contextSwitch: v })}
        />
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="label">{t('in.processes')}</span>
          <button className="btn px-2 py-1 text-xs" onClick={randomize}>
            <Icon name="shuffle" size={14} />
            {t('in.random')}
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-xs text-muted">
                <th className="pb-1 font-medium">{t('in.pid')}</th>
                <th className="pb-1 font-medium">{t('in.arrival')}</th>
                <th className="pb-1 font-medium">{t('in.burst')}</th>
                {usesPriority(alg) && <th className="pb-1 font-medium">{t('in.priority')}</th>}
                {alg === 'mlq' && <th className="pb-1 font-medium">{t('in.queue')}</th>}
                <th />
              </tr>
            </thead>
            <tbody>
              {processes.map((p, i) => (
                <tr key={i}>
                  <td className="pr-1 font-mono text-xs">{p.id}</td>
                  <td className="py-0.5 pr-1">
                    <NumberInput
                      aria-label={`${p.id} ${t('in.arrival')}`}
                      className="input w-16 font-mono"
                      min={LIMITS.arrival[0]}
                      max={LIMITS.arrival[1]}
                      value={p.arrival}
                      onChange={(arrival) => setProc(i, { arrival })}
                    />
                  </td>
                  <td className="py-0.5 pr-1">
                    <NumberInput
                      aria-label={`${p.id} ${t('in.burst')}`}
                      className="input w-16 font-mono"
                      min={LIMITS.burst[0]}
                      max={LIMITS.burst[1]}
                      value={p.burst}
                      onChange={(burst) => setProc(i, { burst })}
                    />
                  </td>
                  {usesPriority(alg) && (
                    <td className="py-0.5 pr-1">
                      <NumberInput
                        aria-label={`${p.id} ${t('in.priority')}`}
                        className="input w-14 font-mono"
                        min={LIMITS.priority[0]}
                        max={LIMITS.priority[1]}
                        value={p.priority}
                        onChange={(priority) => setProc(i, { priority })}
                      />
                    </td>
                  )}
                  {alg === 'mlq' && (
                    <td className="py-0.5 pr-1">
                      <select
                        aria-label={`${p.id} ${t('in.queue')}`}
                        className="input w-auto"
                        value={p.queue}
                        onChange={(e) => setProc(i, { queue: Number(e.target.value) })}
                      >
                        <option value={0}>{t('in.queueFg')}</option>
                        <option value={1}>{t('in.queueBg')}</option>
                      </select>
                    </td>
                  )}
                  <td className="py-0.5 text-right">
                    <button
                      className="btn px-1.5 py-1"
                      disabled={processes.length <= 1}
                      onClick={() =>
                        onChange({
                          ...input,
                          processes: renumber(processes.filter((_, k) => k !== i)),
                        })
                      }
                      aria-label={t('in.remove', { pid: p.id })}
                      title={t('in.remove', { pid: p.id })}
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          className="btn mt-2 w-full"
          disabled={processes.length >= LIMITS.maxProcs}
          onClick={() => {
            const last = processes[processes.length - 1];
            onChange({
              ...input,
              processes: renumber([
                ...processes,
                {
                  id: '',
                  arrival: last ? Math.min(LIMITS.arrival[1], last.arrival + 1) : 0,
                  burst: 3,
                  priority: 2,
                  queue: 0,
                },
              ]),
            });
          }}
        >
          <Icon name="plus" size={14} />
          {t('in.add')}
        </button>
        <p className="mt-2 text-xs text-muted">{t('in.limits')}</p>
      </div>
    </div>
  );
}
