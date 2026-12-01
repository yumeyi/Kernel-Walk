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
import { dmaCode, interruptCode, pollingCode } from './code';
import { LIMITS, METHODS, normalize, simulate, type IoMethod, type IoMethodsInput } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CODES = { polling: pollingCode, interrupt: interruptCode, dma: dmaCode } as const;
const FILES = { polling: 'polling.c', interrupt: 'interrupt.c', dma: 'dma.c' } as const;

export default function IoMethodsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [method, setMethod] = useLessonParam<IoMethod>('method', 'polling', METHODS);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<IoMethodsInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );

  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm, method), [norm, method]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const { comparison } = step.state;
  const activeSummary = comparison.timelines[method].summary;

  const updateInput = (patch: Partial<IoMethodsInput>) => {
    setPresetId('');
    setUrlPreset(null);
    setInput(normalize({ ...norm, ...patch }));
  };

  const narrationParams =
    step.narration.key === 'step.start'
      ? { ...step.narration.params, method: t(`method.${step.state.method}` as StringKey) }
      : step.narration.params;

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('method.group')}
        value={method}
        onChange={(id) => setMethod(id as IoMethod)}
        scenarios={METHODS.map((m) => ({ id: m, label: t(`method.${m}` as StringKey) }))}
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
      <Stage state={step.state} t={t} onSelectMethod={(m) => setMethod(m)} />
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3.5">
      <NumberSlider
        label={t('in.bytes')}
        value={norm.bytes}
        min={LIMITS.bytes.min}
        max={LIMITS.bytes.max}
        unit={t('in.unitBytes')}
        onChange={(bytes) => updateInput({ bytes })}
      />
      <NumberSlider
        label={t('in.deviceTime')}
        value={norm.deviceTime}
        min={LIMITS.deviceTime.min}
        max={LIMITS.deviceTime.max}
        unit={t('in.unitUs')}
        onChange={(deviceTime) => updateInput({ deviceTime })}
      />
      <NumberSlider
        label={t('in.copyCost')}
        value={norm.copyCost}
        min={LIMITS.copyCost.min}
        max={LIMITS.copyCost.max}
        unit={t('in.unitUs')}
        onChange={(copyCost) => updateInput({ copyCost })}
      />
      <NumberSlider
        label={t('in.isrCost')}
        value={norm.isrCost}
        min={LIMITS.isrCost.min}
        max={LIMITS.isrCost.max}
        unit={t('in.unitUs')}
        onChange={(isrCost) => updateInput({ isrCost })}
      />
      <NumberSlider
        label={t('in.dmaSetup')}
        value={norm.dmaSetup}
        min={LIMITS.dmaSetup.min}
        max={LIMITS.dmaSetup.max}
        unit={t('in.unitUs')}
        onChange={(dmaSetup) => updateInput({ dmaSetup })}
      />
    </div>
  );

  const metrics = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric
          label={t('metric.elapsed')}
          value={`${step.state.time} / ${activeSummary.totalTime} µs`}
        />
        <Metric
          label={t('metric.cpuIo')}
          value={`${step.state.cpuIoSoFar} / ${activeSummary.cpuIoTime} µs`}
        />
        <Metric
          label={t('metric.cpuFree')}
          value={`${step.state.cpuOtherSoFar} / ${activeSummary.cpuOtherTime} µs`}
        />
        <Metric
          label={t('metric.irqs')}
          value={`${step.state.interruptsSoFar} / ${activeSummary.interrupts}`}
        />
      </MetricGrid>

      <div className="flex flex-col gap-2">
        <h3 className="label m-0">{t('cmp.heading')}</h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-muted">
                <th className="px-2 py-1.5 font-medium">{t('cmp.col.method')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.total')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.cpuIo')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.poll')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.free')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.pct')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.irq')}</th>
              </tr>
            </thead>
            <tbody>
              {METHODS.map((m) => {
                const s = comparison.timelines[m].summary;
                const active = m === method;
                return (
                  <tr
                    key={m}
                    className={`border-b border-border last:border-b-0 ${
                      active ? 'bg-accent/10 font-semibold text-accent' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-2 py-1.5">
                      {t(`method.${m}` as StringKey)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">{s.totalTime}</td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">{s.cpuIoTime}</td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.cpuPollTime}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.cpuOtherTime}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.cpuUtilizationPct}%
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.interrupts}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col gap-0.5 text-xs text-muted">
          <p className="m-0">
            {t('cmp.bestCpu', {
              method: t(`method.${comparison.bestCpuMethod}` as StringKey),
            })}
          </p>
          <p className="m-0">
            {t('cmp.fastest', {
              method: t(`method.${comparison.fastestMethod}` as StringKey),
            })}
          </p>
        </div>
      </div>
    </div>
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
          content: <CodePanel code={CODES[method]} active={step.marks} title={FILES[method]} />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
        { id: 'metrics', label: tg('panel.metrics'), content: metrics },
      ]}
    />
  );
}
