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
import { doubleCode, errorCacheCode, singleCode, spoolingCode, unbufferedCode } from './code';
import {
  BUF_MODES,
  LIMITS,
  MODES,
  normalize,
  simulate,
  type KernelIoInput,
  type SubsysMode,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CODES = {
  unbuffered: unbufferedCode,
  single: singleCode,
  double: doubleCode,
  spooling: spoolingCode,
  errors: errorCacheCode,
} as const;
const FILES = {
  unbuffered: 'unbuffered.c',
  single: 'single_buf.c',
  double: 'double_buf.c',
  spooling: 'spooler.c',
  errors: 'cache_retry.c',
} as const;

export default function KernelIoSubsystemLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [mode, setMode] = useLessonParam<SubsysMode>('mode', 'double', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<KernelIoInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );

  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm, mode), [norm, mode]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const { comparison } = step.state;

  const updateInput = (patch: Partial<KernelIoInput>) => {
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
        onChange={(id) => setMode(id as SubsysMode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setInput(structuredClone(p.input));
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <Stage state={step.state} t={t} onSelectMode={(m) => setMode(m)} />
    </div>
  );

  const sliders = {
    blocks: (
      <NumberSlider
        key="blocks"
        label={t('in.blocks')}
        value={norm.blocks}
        min={LIMITS.blocks.min}
        max={LIMITS.blocks.max}
        onChange={(blocks) => updateInput({ blocks })}
      />
    ),
    deviceTime: (
      <NumberSlider
        key="deviceTime"
        label={t('in.deviceTime')}
        value={norm.deviceTime}
        min={LIMITS.deviceTime.min}
        max={LIMITS.deviceTime.max}
        unit={t('in.unitMs')}
        onChange={(deviceTime) => updateInput({ deviceTime })}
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
    processTime: (
      <NumberSlider
        key="processTime"
        label={t('in.processTime')}
        value={norm.processTime}
        min={LIMITS.processTime.min}
        max={LIMITS.processTime.max}
        unit={t('in.unitMs')}
        onChange={(processTime) => updateInput({ processTime })}
      />
    ),
    spoolTime: (
      <NumberSlider
        key="spoolTime"
        label={t('in.spoolTime')}
        value={norm.spoolTime}
        min={LIMITS.spoolTime.min}
        max={LIMITS.spoolTime.max}
        unit={t('in.unitMs')}
        onChange={(spoolTime) => updateInput({ spoolTime })}
      />
    ),
    printTime: (
      <NumberSlider
        key="printTime"
        label={t('in.printTime')}
        value={norm.printTime}
        min={LIMITS.printTime.min}
        max={LIMITS.printTime.max}
        unit={t('in.unitMs')}
        onChange={(printTime) => updateInput({ printTime })}
      />
    ),
    maxRetries: (
      <NumberSlider
        key="maxRetries"
        label={t('in.maxRetries')}
        value={norm.maxRetries}
        min={LIMITS.maxRetries.min}
        max={LIMITS.maxRetries.max}
        onChange={(maxRetries) => updateInput({ maxRetries })}
      />
    ),
    faultCount: (
      <NumberSlider
        key="faultCount"
        label={t('in.faultCount')}
        value={norm.faultCount}
        min={LIMITS.faultCount.min}
        max={LIMITS.faultCount.max}
        onChange={(faultCount) => updateInput({ faultCount })}
      />
    ),
  };

  const inputs = (
    <div className="flex flex-col gap-3.5">
      {/* only the inputs the current mode actually uses */}
      {mode === 'spooling' ? (
        <>
          {sliders.spoolTime}
          {sliders.printTime}
        </>
      ) : mode === 'errors' ? (
        <>
          {sliders.maxRetries}
          {sliders.faultCount}
        </>
      ) : (
        <>
          {sliders.blocks}
          {sliders.deviceTime}
          {sliders.copyTime}
          {sliders.processTime}
        </>
      )}
    </div>
  );

  const metrics =
    mode === 'spooling' ? (
      <div className="flex flex-col gap-4">
        <p className="m-0 text-xs text-muted">{t('metric.note.spooling')}</p>
        <MetricGrid>
          <Metric
            label={t('metric.directWait')}
            value={`${comparison.spooling.directAvgWait} ms`}
          />
          <Metric label={t('metric.spoolWait')} value={`${comparison.spooling.spoolAvgWait} ms`} />
          <Metric
            label={t('metric.directDone')}
            value={`${comparison.spooling.directPrinterDone} ms`}
          />
          <Metric
            label={t('metric.spoolDone')}
            value={`${comparison.spooling.spoolPrinterDone} ms`}
          />
        </MetricGrid>
        <div className="flex flex-col gap-2">
          <h3 className="label m-0">{t('scmp.heading')}</h3>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-muted">
                  <th className="px-2 py-1.5 font-medium">{t('scmp.col.approach')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('scmp.col.avgWait')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('scmp.col.printed')}</th>
                  <th className="px-2 py-1.5 text-right font-medium">{t('scmp.col.concurrent')}</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border">
                  <td className="px-2 py-1.5">{t('scmp.direct')}</td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.spooling.directAvgWait}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.spooling.directPrinterDone}
                  </td>
                  <td className="px-2 py-1.5 text-right text-muted">{t('scmp.no')}</td>
                </tr>
                <tr className="bg-accent/10 font-semibold text-accent">
                  <td className="px-2 py-1.5">{t('scmp.spool')}</td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.spooling.spoolAvgWait}
                  </td>
                  <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                    {comparison.spooling.spoolPrinterDone}
                  </td>
                  <td className="px-2 py-1.5 text-right text-ok">{t('scmp.yes')}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    ) : mode === 'errors' ? (
      <div className="flex flex-col gap-4">
        <p className="m-0 text-xs text-muted">{t('metric.note.errors')}</p>
        <MetricGrid>
          <Metric
            label={t('metric.hits')}
            value={`${step.state.ecSoFar.hits}/${step.state.ecSoFar.requests}`}
          />
          <Metric label={t('metric.attempts')} value={step.state.ecSoFar.attempts} />
          <Metric label={t('metric.retries')} value={step.state.ecSoFar.retries} />
          <Metric
            label={t('metric.outcome')}
            value={t(`ec.status.${step.state.ecSoFar.outcome}` as StringKey)}
          />
        </MetricGrid>
      </div>
    ) : (
      (() => {
        const sum = comparison.buffering.timelines[mode].summary;
        return (
          <div className="flex flex-col gap-4">
            <p className="m-0 text-xs text-muted">{t('metric.note.buffering')}</p>
            <MetricGrid>
              <Metric
                label={t('metric.elapsed')}
                value={`${step.state.time} / ${sum.totalTime} ms`}
              />
              <Metric label={t('metric.devUtil')} value={`${sum.deviceUtilPct}%`} />
              <Metric label={t('metric.copyTotal')} value={`${sum.copyTotalTime} ms`} />
              <Metric label={t('metric.speedup')} value={`${sum.speedupVsUnbuf}×`} />
            </MetricGrid>
            <div className="flex flex-col gap-2">
              <h3 className="label m-0">{t('bcmp.heading')}</h3>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-border bg-surface-2 text-left text-muted">
                      <th className="px-2 py-1.5 font-medium">{t('bcmp.col.mode')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('bcmp.col.total')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('bcmp.col.dev')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('bcmp.col.copy')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">{t('bcmp.col.util')}</th>
                      <th className="px-2 py-1.5 text-right font-medium">
                        {t('bcmp.col.speedup')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {BUF_MODES.map((m) => {
                      const s = comparison.buffering.timelines[m].summary;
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
                            {s.deviceBusyTime}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.copyTotalTime}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.deviceUtilPct}%
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                            {s.speedupVsUnbuf}×
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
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
