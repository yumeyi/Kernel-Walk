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
import { INSTRUCTIONS, PHASES, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function DualModeLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'syscall', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const { completed, jumpToPhase } = usePhaseJump(trace, player);
  const phaseItems = useMemo(
    () => railItems(PHASES, trace, (p) => t(`phase.${p}` as StringKey)),
    [trace, t],
  );

  const table = (
    <table className="w-full border-collapse text-xs">
      <thead>
        <tr className="text-left text-muted">
          <th className="py-1 pr-2 font-medium">{t('instr.name')}</th>
          <th className="py-1 font-medium">{t('instr.allowed')}</th>
        </tr>
      </thead>
      <tbody>
        {INSTRUCTIONS.map((i) => (
          <tr key={i.id} className="border-t border-border/60 align-top">
            <th scope="row" className="py-1.5 pr-2 text-left font-normal">
              <span className="font-mono">{i.name}</span>
              <br />
              <span className="text-muted">{t(`instr.${i.id}` as StringKey)}</span>
            </th>
            <td className={`py-1.5 font-semibold ${i.privileged ? 'text-err' : 'text-ok'}`}>
              {t(i.privileged ? 'instr.no' : 'instr.yes')}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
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
          content: <CodePanel code={code} active={step.marks} title="entry.c" />,
        },
        { id: 'instr', label: t('panel.instr'), content: table },
      ]}
    />
  );
}
