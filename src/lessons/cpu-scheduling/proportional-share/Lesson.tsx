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
  GROUPS,
  LIMITS,
  metrics,
  MODES,
  simulate,
  type GroupId,
  type ShareInput,
  type ShareMode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function ProportionalShareLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | ShareMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [input, setInput] = useState<ShareInput>(() => {
    const base = structuredClone(initialPreset.input);
    return urlMode ? { ...base, mode: urlMode } : base;
  });

  const seedId = useId();
  const groupAId = useId();
  const groupBId = useId();

  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const summary = useMemo(() => metrics(trace), [trace]);
  const code = codeFor(input.mode);

  const edit = (next: ShareInput) => {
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
          const mode = m as ShareMode;
          setUrlMode(mode);

          setInput((prev) => ({ ...prev, mode }));
        }}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />

      <Stage state={step.state} onSeek={(time) => player.seek(time)} t={t} />
    </div>
  );

  const inputsPanel = (
    <div className="flex flex-col gap-4">
      <div>
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <p className="label m-0">{t('in.procs')}</p>
          <span className="text-[11px] text-muted">
            {t('in.limit', { min: LIMITS.minProcs, max: LIMITS.maxProcs })}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {input.procs.map((p, i) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <span className="inline-flex w-10 items-center gap-1.5 font-mono text-xs">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {p.id}
              </span>
              <NumberInput
                aria-label={`${p.id} ${t('in.tickets')}`}
                className="input w-20 py-0.5 text-right font-mono"
                value={p.tickets}
                min={LIMITS.tickets[0]}
                max={LIMITS.tickets[1]}
                onChange={(tickets) =>
                  edit({
                    ...input,
                    procs: input.procs.map((x, j) => (j === i ? { ...x, tickets } : x)),
                  })
                }
              />
              {input.mode === 'fair-share' && (
                <select
                  aria-label={`${p.id} ${t('in.group')}`}
                  className="input py-0.5 text-xs"
                  value={p.group}
                  onChange={(e) =>
                    edit({
                      ...input,
                      procs: input.procs.map((x, j) =>
                        j === i ? { ...x, group: e.target.value as GroupId } : x,
                      ),
                    })
                  }
                >
                  {GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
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
                    tickets: 100,
                    group: (input.procs.length % 2 === 0 ? 'A' : 'B') as GroupId,
                  },
                ].slice(0, LIMITS.maxProcs),
              })
            }
          >
            {t('in.add')}
          </button>
        </div>
      </div>

      <NumberSlider
        label={t('in.ticks')}
        value={input.ticks}
        min={LIMITS.ticks[0]}
        max={LIMITS.ticks[1]}
        step={1}
        onChange={(ticks) => edit({ ...input, ticks: Math.round(ticks) })}
      />

      {input.mode === 'lottery' && (
        <div className="flex flex-col gap-1">
          <label htmlFor={seedId} className="text-xs text-muted">
            {t('in.seed')}
          </label>
          <div className="flex items-center gap-2">
            <NumberInput
              id={seedId}
              className="input w-24 py-0.5 text-right font-mono"
              value={input.seed}
              min={LIMITS.seed[0]}
              max={LIMITS.seed[1]}
              onChange={(seed) => edit({ ...input, seed })}
            />
            <button
              type="button"
              className="btn py-0.5 text-xs"
              onClick={() =>
                edit({
                  ...input,
                  seed: input.seed >= LIMITS.seed[1] ? LIMITS.seed[0] : input.seed + 1,
                })
              }
            >
              {t('in.newSeed')}
            </button>
          </div>
        </div>
      )}

      {input.mode === 'fair-share' && (
        <div className="flex flex-col gap-2">
          <p className="label m-0">{t('in.groupWeights')}</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor={groupAId} className="text-xs text-muted">
                {t('in.groupWeight', { g: 'A' })}
              </label>
              <NumberInput
                id={groupAId}
                className="input py-0.5 text-right font-mono"
                value={input.groupWeights.A}
                min={LIMITS.groupWeight[0]}
                max={LIMITS.groupWeight[1]}
                onChange={(A) => edit({ ...input, groupWeights: { ...input.groupWeights, A } })}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={groupBId} className="text-xs text-muted">
                {t('in.groupWeight', { g: 'B' })}
              </label>
              <NumberInput
                id={groupBId}
                className="input py-0.5 text-right font-mono"
                value={input.groupWeights.B}
                min={LIMITS.groupWeight[0]}
                max={LIMITS.groupWeight[1]}
                onChange={(B) => edit({ ...input, groupWeights: { ...input.groupWeights, B } })}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  const metricsPanel = (
    <div className="flex flex-col gap-3">
      <MetricGrid>
        <Metric label={t('m.ticks')} value={summary.totalTicks} />
        <Metric label={t('m.maxErr')} value={`${nf(summary.maxAbsErrorPct, 1)}%`} />
        <Metric label={t('m.totalTickets')} value={step.state.totalTickets} />
      </MetricGrid>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-1 pr-2 font-medium">{t('m.proc')}</th>
              <th className="px-2 font-medium">{t('m.actual')}</th>
              <th className="px-2 font-medium">{t('m.target')}</th>
              <th className="px-2 font-medium">{t('m.diff')}</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {summary.rows.map((row, i) => (
              <tr key={row.id} className="border-b border-border/60">
                <td className="py-1 pr-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm align-middle"
                    style={{ background: procFill(i) }}
                  />{' '}
                  {row.id}
                </td>
                <td className="px-2">{`${nf(row.actualShare * 100, 1)}% (${row.actualTicks})`}</td>
                <td className="px-2 text-muted">{`${nf(row.targetShare * 100, 1)}%`}</td>
                <td className="px-2">
                  {row.errorPct >= 0 ? `+${nf(row.errorPct, 1)}%` : `${nf(row.errorPct, 1)}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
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
