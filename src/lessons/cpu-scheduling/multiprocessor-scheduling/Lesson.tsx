import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { procFill } from '@/components/procColor';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  AFFINITIES,
  BALANCES,
  LIMITS,
  metrics,
  MODES,
  simulate,
  type AffinityKind,
  type BalanceKind,
  type MpInput,
  type MpMode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function MultiprocessorSchedulingLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | MpMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [input, setInput] = useState<MpInput>(() => {
    const base = structuredClone(initialPreset.input);
    return urlMode ? { ...base, mode: urlMode } : base;
  });

  const affId = useId();
  const balId = useId();
  const numaId = useId();
  const hmpId = useId();

  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const summary = useMemo(() => metrics(trace), [trace]);
  const code = codeFor(input.mode);

  const edit = (next: MpInput) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput(next);
  };

  const nf = (n: number, d = 1) => n.toLocaleString(locale, { maximumFractionDigits: d });

  const stage = (
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label={t('presets.label')}
      >
        {PRESETS.map((p) => {
          const on = activePreset === p.id && input.mode === p.input.mode;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              className={`btn text-xs ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => {
                setActivePreset(p.id);
                setUrlPreset(p.id);
                setUrlMode(null);
                setInput(structuredClone(p.input));
              }}
            >
              {tl(p.label)}
            </button>
          );
        })}
      </div>

      <ScenarioTabs
        label={t('mode.label')}
        value={input.mode}
        onChange={(m) => {
          const mode = m as MpMode;
          setUrlMode(mode);

          setInput((prev) => ({ ...prev, mode }));
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />

      {trace[trace.length - 1]!.state.truncated && (
        <p
          role="alert"
          className="m-0 rounded-md border border-warn/60 bg-warn/10 px-3 py-1.5 text-xs text-warn"
        >
          {t('in.truncated', { max: LIMITS.maxTicks })}
        </p>
      )}

      <Stage
        state={step.state}
        total={summary.makespan}
        onSeek={(time) => player.seek(time)}
        t={t}
      />
    </div>
  );

  const inputsPanel = (
    <div className="flex flex-col gap-4">
      {/* every mode round-robins within a core, so the quantum always applies */}
      <NumberSlider
        label={t('in.quantum')}
        value={input.quantum}
        min={LIMITS.quantum[0]}
        max={LIMITS.quantum[1]}
        step={1}
        onChange={(quantum) => edit({ ...input, quantum: Math.round(quantum) })}
      />

      {input.mode === 'per-core' && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-1">
            <label htmlFor={affId} className="text-xs text-muted">
              {t('in.affinity')}
            </label>
            <select
              id={affId}
              className="input text-xs"
              value={input.affinity}
              onChange={(e) => edit({ ...input, affinity: e.target.value as AffinityKind })}
            >
              {AFFINITIES.map((a) => (
                <option key={a} value={a}>
                  {a === 'soft' ? t('in.affinitySoft') : t('in.affinityHard')}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label htmlFor={balId} className="text-xs text-muted">
              {t('in.balance')}
            </label>
            <select
              id={balId}
              className="input text-xs"
              // hard affinity pins every process to its core, so nothing is ever balanced
              disabled={input.affinity === 'hard'}
              title={input.affinity === 'hard' ? t('in.balanceHard') : undefined}
              value={input.balance}
              onChange={(e) => edit({ ...input, balance: e.target.value as BalanceKind })}
            >
              {BALANCES.map((b) => (
                <option key={b} value={b}>
                  {b === 'none'
                    ? t('in.balanceNone')
                    : b === 'pull'
                      ? t('in.balancePull')
                      : t('in.balancePush')}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {input.mode === 'numa' && (
        <label htmlFor={numaId} className="flex items-center gap-2 text-xs">
          <input
            id={numaId}
            type="checkbox"
            checked={input.numaAware}
            onChange={(e) => edit({ ...input, numaAware: e.target.checked })}
          />
          {t('in.numaAware')}
        </label>
      )}

      {input.mode === 'hmp' && (
        <label htmlFor={hmpId} className="flex items-center gap-2 text-xs">
          <input
            id={hmpId}
            type="checkbox"
            checked={input.hmpAware}
            onChange={(e) => edit({ ...input, hmpAware: e.target.checked })}
          />
          {t('in.hmpAware')}
        </label>
      )}

      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <p className="label m-0">{t('in.procs')}</p>
          <span className="text-[11px] text-muted">
            {t('in.limit', { min: LIMITS.minProcs, max: LIMITS.maxProcs })}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {input.procs.map((p, i) => (
            <div key={p.id} className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex w-9 items-center gap-1 font-mono text-xs">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {p.id}
              </span>
              <NumberInput
                aria-label={`${p.id} ${t('in.burst')}`}
                className="input w-16 py-0.5 text-right font-mono"
                value={p.burst}
                min={LIMITS.burst[0]}
                max={LIMITS.burst[1]}
                onChange={(burst) =>
                  edit({
                    ...input,
                    procs: input.procs.map((x, j) => (j === i ? { ...x, burst } : x)),
                  })
                }
              />
              {(input.mode === 'per-core' ||
                (input.mode === 'numa' && !input.numaAware) ||
                (input.mode === 'hmp' && !input.hmpAware)) && (
                <select
                  aria-label={`${p.id} ${t('in.initCore')}`}
                  className="input py-0.5 text-xs"
                  value={p.initialCore}
                  onChange={(e) =>
                    edit({
                      ...input,
                      procs: input.procs.map((x, j) =>
                        j === i ? { ...x, initialCore: Number(e.target.value) as 0 | 1 } : x,
                      ),
                    })
                  }
                >
                  <option value={0}>CPU 0</option>
                  <option value={1}>CPU 1</option>
                </select>
              )}
              {input.mode === 'numa' && (
                <select
                  aria-label={`${p.id} ${t('in.homeNode')}`}
                  className="input py-0.5 text-xs"
                  value={p.homeNode}
                  onChange={(e) =>
                    edit({
                      ...input,
                      procs: input.procs.map((x, j) =>
                        j === i ? { ...x, homeNode: Number(e.target.value) as 0 | 1 } : x,
                      ),
                    })
                  }
                >
                  <option value={0}>{t('in.node', { n: 0 })}</option>
                  <option value={1}>{t('in.node', { n: 1 })}</option>
                </select>
              )}
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={input.procs.length <= LIMITS.minProcs}
                aria-label={t('in.removeOf', { id: p.id })}
                onClick={() =>
                  edit({
                    ...input,
                    procs: input.procs
                      .filter((_, j) => j !== i)
                      .map((x, idx) => ({ ...x, id: `P${idx + 1}` })),
                  })
                }
              >
                {t('in.remove')}
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn text-xs"
            disabled={input.procs.length >= LIMITS.maxProcs}
            onClick={() =>
              edit({
                ...input,
                procs: [
                  ...input.procs,
                  {
                    id: `P${input.procs.length + 1}`,
                    burst: 4,
                    initialCore: (input.procs.length % 2) as 0 | 1,
                    homeNode: (input.procs.length % 2) as 0 | 1,
                  },
                ].slice(0, LIMITS.maxProcs),
              })
            }
          >
            {t('in.add')}
          </button>
        </div>
      </div>
    </div>
  );

  const metricsPanel = (
    <MetricGrid>
      <Metric label={t('m.makespan')} value={summary.makespan} />
      <Metric label={t('m.avgTat')} value={nf(summary.avgTurnaround, 2)} />
      <Metric label={t('m.migrations')} value={summary.migrations} />
      <Metric label={t('m.misses')} value={summary.cacheMisses} />
      <Metric label={t('m.util0')} value={`${nf(summary.util0 * 100, 1)}%`} />
      <Metric label={t('m.util1')} value={`${nf(summary.util1 * 100, 1)}%`} />
      {input.mode === 'numa' && <Metric label={t('m.numaStalls')} value={summary.numaStalls} />}
      {input.mode === 'hmp' && <Metric label={t('m.energy')} value={summary.energyUnits} />}
    </MetricGrid>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title={`${input.mode}.c`} />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputsPanel },
        { id: 'metrics', label: tg('panel.metrics'), content: metricsPanel },
      ]}
    />
  );
}
