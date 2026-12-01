import { useCallback, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { procFill } from '@/components/procColor';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  LIMITS,
  markerKind,
  metrics,
  MODES,
  simulate,
  type CfsInput,
  type LinuxSchedMode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LinuxCfsLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | LinuxSchedMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [input, setInput] = useState<CfsInput>(() => {
    const base = structuredClone(initialPreset.input);
    return urlMode ? { ...base, mode: urlMode } : base;
  });

  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const summary = useMemo(() => metrics(trace), [trace]);
  const code = codeFor(input.mode);
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      const st = trace[i]!.state;
      if (st.done || st.running === null || st.rbOrder.length < 2) return null;
      // Mid-slice EEVDF does not pick at all (the running task keeps the CPU), so only ask at
      // real decisions; otherwise "which task will it pick" has a surprising answer.
      if (trace[i]!.narration.key.startsWith('step.eevdfKeep')) return null;
      const options = [...st.rbOrder]
        .sort((a, b) => a - b)
        .map((idx) => {
          const tk = st.tasks[idx]!;
          return { id: tk.id, label: tk.id };
        });
      return {
        prompt: t('predict.q', { t: st.time, mode: st.mode.toUpperCase() }),
        options,
        answer: st.tasks[st.running]!.id,
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  const markers = useMemo(
    () =>
      trace.flatMap((_, index): PlayerMarker[] => {
        const kind = markerKind(trace, index);
        if (kind === 'wake') return [{ index, tone: 'accent', label: t('mark.wake') }];
        if (kind === 'cs') return [{ index, tone: 'warn', label: t('stage.cs') }];
        return [];
      }),
    [trace, t],
  );

  const edit = (next: CfsInput) => {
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
          const mode = m as LinuxSchedMode;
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
          <p className="label m-0">{t('in.tasks')}</p>
          <span className="text-[11px] text-muted">
            {t('in.limit', { min: LIMITS.minTasks, max: LIMITS.maxTasks })}
          </span>
        </div>
        <div className="flex flex-col gap-2">
          {input.tasks.map((tk, i) => (
            <div key={tk.id} className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex w-8 items-center gap-1 font-mono text-xs">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {tk.id}
              </span>
              <label className="flex items-center gap-1 text-[11px] text-muted">
                {t('in.nice')}
                <NumberInput
                  aria-label={`${tk.id} ${t('in.nice')}`}
                  className="input w-12 py-0.5 text-right font-mono"
                  value={tk.nice}
                  min={LIMITS.nice[0]}
                  max={LIMITS.nice[1]}
                  onChange={(nice) =>
                    edit({
                      ...input,
                      tasks: input.tasks.map((x, j) => (j === i ? { ...x, nice } : x)),
                    })
                  }
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-muted">
                {t('in.arrival')}
                <NumberInput
                  aria-label={`${tk.id} ${t('in.arrival')}`}
                  className="input w-12 py-0.5 text-right font-mono"
                  value={tk.arrival}
                  min={LIMITS.arrival[0]}
                  max={LIMITS.arrival[1]}
                  onChange={(arrival) =>
                    edit({
                      ...input,
                      tasks: input.tasks.map((x, j) => (j === i ? { ...x, arrival } : x)),
                    })
                  }
                />
              </label>
              {input.mode === 'eevdf' && (
                <label className="flex items-center gap-1 text-[11px] text-muted">
                  {t('in.slice')}
                  <NumberInput
                    aria-label={`${tk.id} ${t('in.slice')}`}
                    className="input w-12 py-0.5 text-right font-mono"
                    value={tk.slice}
                    min={LIMITS.slice[0]}
                    max={LIMITS.slice[1]}
                    onChange={(slice) =>
                      edit({
                        ...input,
                        tasks: input.tasks.map((x, j) => (j === i ? { ...x, slice } : x)),
                      })
                    }
                  />
                </label>
              )}
              <button
                type="button"
                className="btn py-0.5 text-xs"
                disabled={input.tasks.length <= LIMITS.minTasks}
                aria-label={t('in.removeOf', { id: tk.id })}
                onClick={() =>
                  edit({
                    ...input,
                    tasks: input.tasks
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
            disabled={input.tasks.length >= LIMITS.maxTasks}
            onClick={() =>
              edit({
                ...input,
                tasks: [
                  ...input.tasks,
                  { id: `P${input.tasks.length + 1}`, nice: 0, arrival: 0, slice: 3 },
                ].slice(0, LIMITS.maxTasks),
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
    </div>
  );

  const metricsPanel = (
    <div className="flex flex-col gap-3">
      <MetricGrid>
        <Metric label={t('m.ticks')} value={`${summary.totalTicks} ms`} />
        <Metric label={t('m.vclk')} value={nf(summary.virtualClock, 2)} />
      </MetricGrid>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr className="border-b border-border text-left text-muted">
              <th className="py-1 pr-2 font-medium">{t('m.task')}</th>
              <th className="px-2 font-medium">{t('m.weight')}</th>
              <th className="px-2 font-medium">{t('m.actual')}</th>
              <th className="px-2 font-medium">{t('m.target')}</th>
              <th className="px-2 font-medium">{t('m.vr')}</th>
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
                <td className="px-2">{row.weight}</td>
                <td className="px-2">{`${nf(row.actualShare * 100, 1)}% (${row.runTicks})`}</td>
                <td className="px-2 text-muted">{`${nf(row.targetShare * 100, 1)}%`}</td>
                <td className="px-2">{nf(row.vruntime, 2)}</td>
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
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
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
