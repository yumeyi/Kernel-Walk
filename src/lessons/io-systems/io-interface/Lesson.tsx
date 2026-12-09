import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { asyncCode, blockingCode, nonblockingCode, vectoredCode } from './code';
import {
  IO_MODELS,
  LIMITS,
  MODES,
  normalize,
  simulate,
  type IoInterfaceInput,
  type IoMode,
} from './engine';
import { PRESETS, type DeviceClass } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CODES = {
  blocking: blockingCode,
  nonblocking: nonblockingCode,
  async: asyncCode,
  vectored: vectoredCode,
} as const;
const FILES = {
  blocking: 'blocking.c',
  nonblocking: 'nonblocking.c',
  async: 'async.c',
  vectored: 'vectored.c',
} as const;

export default function IoInterfaceLesson() {
  const { t: tg, tl, withColon } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<IoMode>('mode', 'blocking', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<IoInterfaceInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );

  // The device is part of the scenario, not of the slider values: editing an input keeps it, so a
  // regular file stays one (Fix16 M-U18-01). Only choosing a preset changes it.
  const [deviceClass, setDeviceClass] = useState<DeviceClass>(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).deviceClass,
  );

  const norm = useMemo(() => normalize(input), [input]);
  // O_NONBLOCK does not apply to a regular (disk) file.
  const regularFile = deviceClass === 'block';
  const trace = useMemo(() => simulate(norm, mode, { regularFile }), [norm, mode, regularFile]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const { comparison } = step.state;

  const updateInput = (patch: Partial<IoInterfaceInput>) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(normalize({ ...norm, ...patch }));
  };

  const narrationParams =
    step.narration.key === 'step.start'
      ? { ...step.narration.params, mode: t(`mode.${step.state.mode}` as StringKey) }
      : step.narration.params;

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.group')}
        value={mode}
        onChange={(id) => setMode(id as IoMode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setDeviceClass(p.deviceClass);
          setInput(structuredClone(p.input));
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <div className="flex items-center gap-2 text-xs text-muted">
        <span>{withColon(t('dev.badge'))}</span>
        <span className="rounded-md border border-border bg-surface-2 px-2 py-0.5 font-medium text-text">
          {t(`dev.${deviceClass}` as StringKey)}
        </span>
      </div>
      <Stage state={step.state} t={t} onSelectMode={(m) => setMode(m)} />
    </div>
  );

  const sliders = {
    deviceWait: (
      <NumberSlider
        key="deviceWait"
        label={t('in.deviceWait')}
        value={norm.deviceWait}
        min={LIMITS.deviceWait.min}
        max={LIMITS.deviceWait.max}
        unit={t('in.unitMs')}
        onChange={(deviceWait) => updateInput({ deviceWait })}
      />
    ),
    copyTime: (
      <NumberSlider
        key="copyTime"
        label={t('in.copyTime')}
        value={norm.copyTime}
        min={LIMITS.copyTime.min}
        max={LIMITS.copyTime.max}
        unit={t('in.unitMs')}
        onChange={(copyTime) => updateInput({ copyTime })}
      />
    ),
    syscallCost: (
      <NumberSlider
        key="syscallCost"
        label={t('in.syscallCost')}
        value={norm.syscallCost}
        min={LIMITS.syscallCost.min}
        max={LIMITS.syscallCost.max}
        unit={t('in.unitMs')}
        onChange={(syscallCost) => updateInput({ syscallCost })}
      />
    ),
    pollInterval: (
      <NumberSlider
        key="pollInterval"
        label={t('in.pollInterval')}
        value={norm.pollInterval}
        min={LIMITS.pollInterval.min}
        max={LIMITS.pollInterval.max}
        unit={t('in.unitMs')}
        onChange={(pollInterval) => updateInput({ pollInterval })}
      />
    ),
    appWork: (
      <NumberSlider
        key="appWork"
        label={t('in.appWork')}
        value={norm.appWork}
        min={LIMITS.appWork.min}
        max={LIMITS.appWork.max}
        unit={t('in.unitMs')}
        onChange={(appWork) => updateInput({ appWork })}
      />
    ),
    buffers: (
      <NumberSlider
        key="buffers"
        label={t('in.buffers')}
        value={norm.buffers}
        min={LIMITS.buffers.min}
        max={LIMITS.buffers.max}
        onChange={(buffers) => updateInput({ buffers })}
      />
    ),
  };

  const inputs = (
    <div className="flex flex-col gap-3.5">
      {/* only the inputs the current mode (and its comparison) actually uses */}
      {mode === 'vectored' ? (
        <>
          {sliders.buffers}
          {sliders.syscallCost}
          {sliders.copyTime}
        </>
      ) : (
        <>
          {sliders.deviceWait}
          {sliders.copyTime}
          {sliders.syscallCost}
          {sliders.pollInterval}
          {sliders.appWork}
        </>
      )}
    </div>
  );

  const metrics =
    mode === 'vectored' ? (
      <div className="flex flex-col gap-4">
        <MetricGrid>
          <Metric
            label={t('metric.vecTime')}
            value={`${comparison.vectored.summary.vectoredTime} ms`}
          />
          <Metric
            label={t('metric.sepTime')}
            value={`${comparison.vectored.summary.separateTime} ms`}
          />
          <Metric
            label={t('metric.callsSaved')}
            value={comparison.vectored.summary.syscallsSaved}
          />
          <Metric
            label={t('metric.timeSaved')}
            value={`${comparison.vectored.summary.timeSaved} ms`}
          />
        </MetricGrid>
        <div className="flex flex-col gap-2">
          <h3 className="label m-0">{t('vcmp.heading')}</h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-muted">
                  <th className="px-2 py-1.5 font-medium">{t('vcmp.col.approach')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('vcmp.col.total')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('vcmp.col.calls')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('vcmp.col.atomic')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="px-2 py-1.5 font-mono">{t('lane.sep', { k: norm.buffers })}</td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.vectored.summary.separateTime}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.vectored.summary.separateSyscalls}
                  </td>
                  <td className="px-2 py-1.5 text-right text-muted">{t('vcmp.no')}</td>
                </tr>
                <tr className="bg-accent/10 font-semibold text-accent">
                  <td className="px-2 py-1.5 font-mono">{t('lane.vec')}</td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.vectored.summary.vectoredTime}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.vectored.summary.vectoredSyscalls}
                  </td>
                  <td className="px-2 py-1.5 text-right text-ok">{t('vcmp.yesFile')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ) : (
      (() => {
        const activeSum = comparison.models[mode].summary;
        return (
          <div className="flex flex-col gap-4">
            <MetricGrid>
              <Metric
                label={t('metric.elapsed')}
                value={`${step.state.time} / ${activeSum.totalTime} ms`}
              />
              <Metric label={t('metric.block')} value={`${activeSum.ioBlockTime} ms`} />
              <Metric
                label={t('metric.calls')}
                value={`${step.state.syscallsSoFar} / ${activeSum.syscalls}`}
              />
              <Metric label={t('metric.overlap')} value={`${activeSum.overlappedWork} ms`} />
            </MetricGrid>
            <div className="flex flex-col gap-2">
              <h3 className="label m-0">{t('cmp.heading')}</h3>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-left text-muted">
                      <th className="px-2 py-1.5 font-medium">{t('cmp.col.model')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.total')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.ioDone')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.block')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.calls')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.eagain')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.overlap')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {IO_MODELS.map((m) => {
                      const s = comparison.models[m].summary;
                      const on = m === mode;
                      return (
                        <tr
                          key={m}
                          className={`border-b border-border last:border-b-0 ${
                            on ? 'bg-accent/10 font-semibold text-accent' : ''
                          }`}
                        >
                          <td className="whitespace-nowrap px-2 py-1.5">
                            {t(`mode.${m}` as StringKey)}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.totalTime}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.ioCompleteTime}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.ioBlockTime}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.syscalls}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.eagainCount}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.overlappedWork}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="m-0 text-xs text-muted">
                {comparison.fastestModels.length === 1
                  ? t('cmp.fastest', {
                      model: t(`mode.${comparison.fastestModels[0]!}` as StringKey),
                    })
                  : t('cmp.tie', {
                      time: comparison.models[comparison.fastestModels[0]!].summary.totalTime,
                      models: comparison.fastestModels
                        .map((m) => t(`mode.${m}` as StringKey))
                        .join(t('cmp.tieSep')),
                    })}
              </p>
            </div>
          </div>
        );
      })()
    );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, narrationParams)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={CODES[mode]} active={step.marks} title={FILES[mode]} />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'metrics', label: tg('panel.metrics'), content: metrics },
      ]}
    />
  );
}
