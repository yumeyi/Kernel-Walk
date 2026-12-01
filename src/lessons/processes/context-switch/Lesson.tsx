import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { PhaseRail } from '@/components/PhaseRail';
import { railItems, usePhaseJump } from '@/components/usePhaseJump';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { PHASES, SCENARIOS, directCostUs, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function ContextSwitchLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'timer', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;
  // Step 0 is the program already running ("resume"): the starting point, not a stage of the switch.
  const phases = useMemo(
    () => trace.map((s, i) => ({ state: { phase: i === 0 ? null : s.state.phase } })),
    [trace],
  );
  const { completed: done, jumpToPhase } = usePhaseJump(phases, player);
  const us = directCostUs(scenario);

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
            items={railItems(PHASES, phases, (p) => t(`phase.${p}` as StringKey))}
            active={player.index === 0 ? null : step.state.phase}
            completed={done}
            onSelect={jumpToPhase}
          />
          <Stage
            state={step.state}
            prev={prevState(trace, Math.min(player.index, trace.length - 1))}
            scenario={scenario}
            t={t}
          />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, {
        ...step.narration.params,
        us,
        kind: t(`word.${step.narration.params?.kind ?? 'process'}` as StringKey),
      })}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="taskstruct.c" />,
        },
        {
          id: 'cost',
          label: t('panel.cost'),
          content: (
            <div className="flex flex-col gap-3 text-sm">
              <div>
                <p className="m-0 font-semibold">{t('cost.direct')}</p>
                <p className="m-0 text-xs">{t('cost.direct.d', { us })}</p>
              </div>
              <div>
                <p className="m-0 font-semibold">{t('cost.indirect')}</p>
                <p className="m-0 text-xs">{t('cost.indirect.d')}</p>
              </div>
              <p className="m-0 text-xs text-muted">{t('cost.thread')}</p>
              <table className="w-full border-collapse text-xs">
                <caption className="pb-1 text-left text-muted">{t('cost.total')}</caption>
                <tbody>
                  {PRESETS.map((p) => (
                    <tr key={p.id} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-normal">
                        {t(`scenario.${p.id}` as StringKey)}
                      </th>
                      <td className="py-1.5 font-mono">{directCostUs(p.id)} µs</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ),
        },
      ]}
    />
  );
}
