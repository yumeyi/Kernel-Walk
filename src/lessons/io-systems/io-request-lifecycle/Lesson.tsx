import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Metric, MetricGrid } from '@/components/Metric';
import { PhaseRail } from '@/components/PhaseRail';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { railItems, usePhaseJump } from '@/components/usePhaseJump';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { PHASES, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function IoRequestLifecycleLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'dma-miss', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  const { completed: completedPhases, jumpToPhase } = usePhaseJump(trace, player);

  const scenarioPhases = useMemo(
    () => railItems(PHASES, trace, (p) => t(`phase.${p}` as StringKey)),
    [trace, t],
  );

  const metrics = (
    <div className="flex flex-col gap-4">
      <MetricGrid>
        <Metric label={t('metric.modeSw')} value={step.state.modeSwitches} />
        <Metric label={t('metric.ctxSw')} value={step.state.contextSwitches} />
        <Metric label={t('metric.dma')} value={step.state.dmaTransfers} />
        <Metric label={t('metric.copy')} value={step.state.cpuCopies} />
      </MetricGrid>
      <div className="flex flex-col gap-2">
        <h3 className="label m-0">{t('cmp.heading')}</h3>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-surface-2 text-left text-muted">
                <th className="px-2 py-1.5 font-medium">{t('cmp.col.path')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.steps')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.modeSw')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.ctxSw')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.dma')}</th>
                <th className="px-2 py-1.5 text-right font-medium">{t('cmp.col.ret')}</th>
              </tr>
            </thead>
            <tbody>
              {SCENARIOS.map((id) => {
                const s = step.state.summary[id];
                const on = id === scenario;
                return (
                  <tr
                    key={id}
                    className={`border-b border-border last:border-b-0 ${
                      on ? 'bg-accent/10 font-semibold text-accent' : ''
                    }`}
                  >
                    <td className="whitespace-nowrap px-2 py-1.5">
                      {t(`cmp.name.${id}` as StringKey)}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">{s.steps}</td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.modeSwitches}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.contextSwitches}
                    </td>
                    <td className="px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.dmaTransfers}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right font-mono tabular-nums">
                      {s.returnVal}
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

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('scenario.label')}
            value={scenario}
            onChange={(id) => setScenario(id as ScenarioId)}
            scenarios={PRESETS.map((p) => ({
              id: p.id,
              label: tl(p.label),
            }))}
          />
          <PhaseRail
            label={t('phase.title')}
            items={scenarioPhases}
            active={step.state.phase}
            completed={completedPhases}
            onSelect={jumpToPhase}
          />
          <Stage state={step.state} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="io_lifecycle.c" />,
        },
        {
          id: 'metrics',
          label: tg('panel.metrics'),
          content: metrics,
        },
      ]}
    />
  );
}
