import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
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

export default function HardwareVirtualizationLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'exit', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const { completed: completedPhases, jumpToPhase } = usePhaseJump(trace, player);
  const phaseItems = useMemo(
    () => railItems(PHASES, trace, (p) => t(`phase.${p}` as StringKey)),
    [trace, t],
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
              label: t(`scenario.${p.id}` as StringKey),
            }))}
          />
          <PhaseRail
            label={t('phase.title')}
            items={phaseItems}
            // exit/ept start by setting up the VMCS in root mode (no VM entry yet);
            // the walk scenario is already inside its nested page walk on step 1
            active={
              step.state.phase === 'enter' && step.state.guestState === 'saved'
                ? null
                : step.state.phase
            }
            completed={completedPhases}
            onSelect={jumpToPhase}
          />
          <Stage state={step.state} t={t} scenario={scenario} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="vmx.s" lang="asm" />,
        },
      ]}
    />
  );
}
