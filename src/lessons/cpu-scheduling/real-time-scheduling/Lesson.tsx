import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberInput } from '@/components/NumberInput';
import { NumberSlider } from '@/components/NumberSlider';
import { Player, type PlayerMarker } from '@/components/Player';
import { procFill } from '@/components/procColor';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, metrics, MODES, simulate, type RtInput, type RtMode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function RealTimeSchedulingLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [urlMode, setUrlMode] = useLessonParam<'' | RtMode>('mode', '', ['', ...MODES]);
  const initialPreset = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // The preset whose data is loaded; it is shown as active only while its own mode is selected,
  // so a mode switch keeps `?preset=` and a reload shows the same data under the new mode.
  const [activePreset, setActivePreset] = useState<string>(initialPreset.id);
  const [input, setInput] = useState<RtInput>(() => {
    const base = structuredClone(initialPreset.input);
    return urlMode ? { ...base, mode: urlMode } : base;
  });

  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const summary = useMemo(() => metrics(trace), [trace]);
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (
          s.narration.key === 'step.miss' ||
          s.narration.key === 'step.missRelease' ||
          s.narration.key === 'step.doneMiss' ||
          s.narration.key === 'step.doneMissCapped'
        ) {
          return [{ index, tone: 'err', label: t('stage.miss') }];
        }
        if (s.narration.key === 'step.preempt') {
          return [{ index, tone: 'warn', label: t('stage.cs') }];
        }
        return [];
      }),
    [trace, t],
  );

  const intrPct = (input.interruptLatencyUs / Math.max(summary.eventLatencyUs, 1)) * 100;
  const latencyPreview = (
    <div className="rounded-lg border border-border bg-surface-2 p-2.5 text-xs">
      <p className="m-0 mb-1.5 text-muted">
        {t('stage.latencyBar', {
          intr: input.interruptLatencyUs,
          disp: input.dispatchLatencyUs,
          total: summary.eventLatencyUs,
        })}
      </p>
      <div className="flex h-3 overflow-hidden rounded bg-surface">
        <div className="bg-warn" style={{ width: `${intrPct}%` }} />
        <div className="flex-1 bg-accent" />
      </div>
    </div>
  );

  const edit = (next: RtInput) => {
    setActivePreset('');
    setUrlPreset(null);
    setInput(next);
  };

  const nf = (n: number, d = 2) => n.toLocaleString(locale, { maximumFractionDigits: d });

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
          const mode = m as RtMode;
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
              <span className="inline-flex w-9 items-center gap-1 font-mono text-xs">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-sm"
                  style={{ background: procFill(i) }}
                />
                {tk.id}
              </span>
              <label className="flex items-center gap-1 text-[11px] text-muted">
                {t('in.period')}
                <NumberInput
                  aria-label={`${tk.id} ${t('in.period')}`}
                  className="input w-14 py-0.5 text-right font-mono"
                  value={tk.period}
                  min={LIMITS.period[0]}
                  max={LIMITS.period[1]}
                  onChange={(period) =>
                    edit({
                      ...input,
                      tasks: input.tasks.map((x, j) =>
                        j === i ? { ...x, period, exec: Math.min(x.exec, period) } : x,
                      ),
                    })
                  }
                />
              </label>
              <label className="flex items-center gap-1 text-[11px] text-muted">
                {t('in.exec')}
                <NumberInput
                  aria-label={`${tk.id} ${t('in.exec')}`}
                  className="input w-14 py-0.5 text-right font-mono"
                  value={tk.exec}
                  min={LIMITS.exec[0]}
                  max={Math.min(LIMITS.exec[1], tk.period)}
                  onChange={(exec) =>
                    edit({
                      ...input,
                      tasks: input.tasks.map((x, j) => (j === i ? { ...x, exec } : x)),
                    })
                  }
                />
              </label>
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
                      .map((x, idx) => ({ ...x, id: `T${idx + 1}` })),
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
                  { id: `T${input.tasks.length + 1}`, period: 10, exec: 2 },
                ].slice(0, LIMITS.maxTasks),
              })
            }
          >
            {t('in.add')}
          </button>
        </div>
      </div>

      <NumberSlider
        label={t('in.intrLat')}
        value={input.interruptLatencyUs}
        min={LIMITS.interruptUs[0]}
        max={LIMITS.interruptUs[1]}
        unit="µs"
        onChange={(v) => edit({ ...input, interruptLatencyUs: Math.round(v) })}
      />
      <NumberSlider
        label={t('in.dispLat')}
        value={input.dispatchLatencyUs}
        min={LIMITS.dispatchUs[0]}
        max={LIMITS.dispatchUs[1]}
        unit="µs"
        onChange={(v) => edit({ ...input, dispatchLatencyUs: Math.round(v) })}
      />
      {latencyPreview}
    </div>
  );

  const metricsPanel = (
    <div className="flex flex-col gap-3">
      <MetricGrid>
        <Metric label={t('m.util')} value={`${nf(summary.utilization * 100, 1)}%`} />
        <Metric
          label={t('m.bound')}
          value={input.mode === 'rm' ? `${nf(summary.rmBound * 100, 1)}%` : '100%'}
        />
        <Metric label={t('m.misses')} value={summary.misses} />
        <Metric label={t('m.preemptions')} value={summary.preemptions} />
        <Metric label={t('m.latency')} value={`${summary.eventLatencyUs} µs`} />
      </MetricGrid>
      {latencyPreview}
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} markers={markers} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="rt_sched.c" />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputsPanel },
        { id: 'metrics', label: tg('panel.metrics'), content: metricsPanel },
      ]}
    />
  );
}
