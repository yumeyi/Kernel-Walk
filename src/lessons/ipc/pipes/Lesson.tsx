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
import { CODE, FILE } from './code';
import { PHASES, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function PipesLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'basic', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  const { completed, jumpToPhase } = usePhaseJump(trace, player);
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
            onChange={(s) => setScenario(s as ScenarioId)}
            scenarios={PRESETS.map((p) => ({
              id: p.id,
              label: t(`scenario.${p.id}` as StringKey),
            }))}
          />
          <PhaseRail
            label={t('phase.title')}
            items={phaseItems}
            active={step.state.phase}
            completed={completed}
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
          content: <CodePanel code={CODE[scenario]} active={step.marks} title={FILE[scenario]} />,
        },
        {
          id: 'rules',
          label: t('panel.rules'),
          content: (
            <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-sm">
              {([1, 2, 3, 4, 5] as const).map((i) => (
                <li key={i}>{t(`rule.${i}` as StringKey)}</li>
              ))}
            </ol>
          ),
        },
      ]}
    />
  );
}
