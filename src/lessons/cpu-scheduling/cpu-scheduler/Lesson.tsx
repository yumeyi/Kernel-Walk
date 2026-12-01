import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { GanttChart } from '@/components/GanttChart';
import { prevState } from '@/components/delta';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { useCompareParam } from '@/components/useCompareParam';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  ALGORITHMS,
  compareAll,
  MAX_TIME,
  metrics,
  simulate,
  type Algorithm,
  type SchedulerInput,
} from './engine';
import { InputsPanel } from './InputsPanel';
import { MetricsPanel } from './MetricsPanel';
import { describeEvent, narrate } from './narrate';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const DEFAULT_PRESET_ID = PRESETS[1]!.id;
const PRESET_IDS = PRESETS.map((p) => p.id);

export default function CpuSchedulerLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', DEFAULT_PRESET_ID, PRESET_IDS);
  const [urlAlgo, setUrlAlgo] = useLessonParam<'' | Algorithm>('algo', '', ['', ...ALGORITHMS]);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<SchedulerInput>(() => {
    const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[1]!;
    const base = structuredClone(initial.input);
    if (urlAlgo) base.config.algorithm = urlAlgo;
    return base;
  });
  const [activePanel, setActivePanel] = useState<string>('code');
  const algSelectId = useId();
  const vsSelectId = useId();
  // Optional second algorithm on the same processes, shown in lockstep under the main chart.
  const [vs, setVs] = useCompareParam<Algorithm>(ALGORITHMS, input.config.algorithm);
  const presetSelectId = useId();
  const prevUrlAlgo = useRef(urlAlgo);

  // Sync if user navigates via browser back/forward between ?preset=... / ?algo=... links.
  useEffect(() => {
    const presetChanged = presetId !== '' && presetId !== urlPreset;
    const algoChanged = prevUrlAlgo.current !== urlAlgo;
    prevUrlAlgo.current = urlAlgo;
    if (presetChanged) {
      const p = PRESETS.find((x) => x.id === urlPreset);
      if (p) {
        setPresetId(p.id);
        const next = structuredClone(p.input);
        if (urlAlgo) next.config.algorithm = urlAlgo;
        setInput(next);
        return;
      }
    }
    if (algoChanged) {
      const targetAlgo = urlAlgo || PRESETS.find((x) => x.id === presetId)?.input.config.algorithm;
      if (targetAlgo) {
        setInput((prev) =>
          prev.config.algorithm === targetAlgo
            ? prev
            : { ...prev, config: { ...prev.config, algorithm: targetAlgo } },
        );
      }
    }
  }, [urlPreset, urlAlgo, presetId]);

  const updateInput = (next: SchedulerInput) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(next);
  };

  const trace = useMemo(() => simulate(input), [input]);
  const lastState = trace[trace.length - 1]!.state;
  const traceB = useMemo(
    () => (vs ? simulate({ ...input, config: { ...input.config, algorithm: vs } }) : null),
    [input, vs],
  );
  const extraB = useMemo(
    () => (traceB ? traceB.filter((s) => s.state.time > lastState.time) : []),
    [traceB, lastState.time],
  );
  const result = useMemo(() => metrics(trace), [trace]);
  // Lazily run the 8-algorithm comparison only while the Metrics panel is open.
  const comparison = useMemo(
    () => (activePanel === 'metrics' ? compareAll(input) : []),
    [input, activePanel],
  );
  const player = usePlayer(trace.length + extraB.length, trace);
  // "Predict, then see": before each dispatch, guess which ready process the scheduler picks.
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      if (i >= trace.length) return null;
      const st = trace[i]!.state;
      const pick = st.events.find((e) => e.kind === 'select');
      if (!pick || pick.kind !== 'select') return null;
      const candidates = [...new Set([...st.queues.flat(), pick.proc])].sort((a, b) => a - b);
      if (candidates.length < 2) return null;
      return {
        prompt: t('predict.q', { t: st.time }),
        options: candidates.map((p) => ({ id: String(p), label: st.procs[p]?.id ?? '?' })),
        answer: String(pick.proc),
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  // Preemptions, expired quanta and completions, to jump between on the timeline.
  const markers = useMemo(
    () =>
      trace.flatMap((st, index): PlayerMarker[] => {
        const e = st.state.events.find(
          (x) => x.kind === 'preempt' || x.kind === 'quantum' || x.kind === 'complete',
        );
        if (!e) return [];
        const tone = e.kind === 'preempt' ? 'err' : e.kind === 'quantum' ? 'warn' : 'ok';
        return [{ index, tone, label: `t = ${st.state.time} · ${describeEvent(st.state, e, t)}` }];
      }),
    [trace, t],
  );
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const resultB = useMemo(() => (traceB ? metrics(traceB) : null), [traceB]);
  // The comparison step at the same simulated time as the main one (or beyond main's completion).
  const stepB = useMemo(() => {
    if (!traceB) return null;
    if (player.index >= trace.length) {
      return extraB[player.index - trace.length] ?? traceB[traceB.length - 1]!;
    }
    let k = 0;
    while (k + 1 < traceB.length && traceB[k + 1]!.state.time <= step.state.time) k++;
    return traceB[k]!;
  }, [traceB, extraB, player.index, trace.length, step]);
  // Both charts share one time scale so equal times line up.
  const total = Math.max(lastState.time, traceB?.[traceB.length - 1]!.state.time ?? 0);
  const code = codeFor(input.config.algorithm);

  // The comparison schedule is drawn inside the main chart's scroll box (see Stage), so both charts
  // start at the same x, use the same time scale and scroll together.
  const compare = stepB &&
    resultB && {
      label: t('vs.title', { alg: t(`alg.${vs as Algorithm}`) }),
      header: (
        <>
          <p className="label m-0">{t('vs.title', { alg: t(`alg.${vs as Algorithm}`) })}</p>
          <p className="m-0 text-xs tabular-nums text-muted">
            {withColon(t('m.avgWaiting'))}
            <strong className="font-mono text-text">{+resultB.avgWaiting.toFixed(2)}</strong> ·{' '}
            {withColon(t('m.avgTurnaround'))}
            <strong className="font-mono text-text">
              {+resultB.avgTurnaround.toFixed(2)}
            </strong> · {withColon(t('m.switches'))}
            <strong className="font-mono text-text">{resultB.contextSwitches}</strong>
          </p>
        </>
      ),
      chart: (
        <GanttChart
          segments={stepB.state.segments}
          total={total}
          current={stepB.state.done ? undefined : stepB.state.time}
          labelOf={(i) => stepB.state.procs[i]?.id ?? '?'}
          title={t('vs.title', { alg: t(`alg.${vs as Algorithm}`) })}
          csLabel={t('stage.cs')}
          idleLabel={t('stage.idle')}
        />
      ),
    };

  const stage = (
    <div className="flex flex-col gap-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor={presetSelectId} className="text-xs text-muted">
            {t('in.preset')}
          </label>
          <select
            id={presetSelectId}
            className="input"
            value={presetId}
            onChange={(e) => {
              const p = PRESETS.find((x) => x.id === e.target.value);
              if (p) {
                setPresetId(p.id);
                setUrlPreset(p.id);
                setUrlAlgo(null);
                setInput(structuredClone(p.input));
              }
            }}
          >
            <option value="">{t('in.presetPlaceholder')}</option>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {tl(p.label)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={algSelectId} className="text-xs text-muted">
            {t('in.algorithm')}
          </label>
          <select
            id={algSelectId}
            className="input"
            value={input.config.algorithm}
            onChange={(e) => {
              const alg = e.target.value as Algorithm;
              prevUrlAlgo.current = alg;
              setUrlAlgo(alg);
              setInput((prev) => ({
                ...prev,
                config: { ...prev.config, algorithm: alg },
              }));
            }}
          >
            {ALGORITHMS.map((a) => (
              <option key={a} value={a}>
                {t(`alg.${a}`)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={vsSelectId} className="text-xs text-muted">
            {t('in.vs')}
          </label>
          <select
            id={vsSelectId}
            className="input"
            value={vs}
            onChange={(e) => setVs((e.target.value as Algorithm) || null)}
          >
            <option value="">{t('in.vsNone')}</option>
            {ALGORITHMS.filter((a) => a !== input.config.algorithm).map((a) => (
              <option key={a} value={a}>
                {t(`alg.${a}`)}
              </option>
            ))}
          </select>
        </div>
      </div>
      {lastState.truncated && (
        <p
          role="alert"
          className="m-0 rounded-md border border-warn/60 bg-warn/10 px-3 py-1.5 text-xs text-warn"
        >
          {t('stage.truncated', { max: MAX_TIME })}
        </p>
      )}
      <Stage
        state={step.state}
        prev={prevState(trace, player.index)}
        compare={compare || undefined}
        total={total}
        config={input.config}
        summary={result}
        onSeek={(time) => player.seek(time)}
        t={t}
      />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={
        <>
          <strong className="mr-1">{t(step.narration.key, step.narration.params)}</strong>
          {narrate(step.state, t).join(' ')}
        </>
      }
      onPanelChange={setActivePanel}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel code={code} active={step.marks} title={t(`alg.${input.config.algorithm}`)} />
          ),
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: <InputsPanel input={input} onChange={updateInput} t={t} />,
        },
        {
          id: 'metrics',
          label: tg('panel.metrics'),
          content: (
            <MetricsPanel
              metrics={result}
              comparison={comparison}
              current={input.config.algorithm}
              t={t}
            />
          ),
        },
      ]}
    />
  );
}
