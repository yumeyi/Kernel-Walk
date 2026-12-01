import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { PhaseRail } from '@/components/PhaseRail';
import { railItems, usePhaseJump } from '@/components/usePhaseJump';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const ROWS = ['what', 'where', 'count', 'life'] as const;
const PHASES = ['program', 'load', 'run', 'exit'] as const;
type Phase = (typeof PHASES)[number];

/** The life stage a step belongs to, derived from its state. */
function phaseOf(step: ReturnType<typeof simulate>[number]): Phase {
  if (step.state.exited) return 'exit';
  if (!step.state.loaded) return 'program';
  return step.narration.key === 'step.load' ? 'load' : 'run';
}

export default function ProcessMemoryLayoutLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'normal', SCENARIOS);
  const trace = useMemo(() => simulate(scenario), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  // the rail follows the life stage derived from each step
  const phases = useMemo(() => trace.map((s) => ({ state: { phase: phaseOf(s) } })), [trace]);
  const { completed, jumpToPhase } = usePhaseJump(phases, player);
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
            active={phaseOf(step)}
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
          content: <CodePanel code={codeFor(scenario)} active={step.marks} title="layout.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 pr-2 font-medium">{t('cmp.aspect')}</th>
                  <th className="py-1 pr-2 font-medium">{t('cmp.program')}</th>
                  <th className="py-1 font-medium">{t('cmp.process')}</th>
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r} className="border-t border-border/60 align-top">
                    <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                      {t(`cmp.${r}` as StringKey)}
                    </th>
                    <td className="py-1.5 pr-2">{t(`cmp.${r}.p` as StringKey)}</td>
                    <td className="py-1.5">{t(`cmp.${r}.r` as StringKey)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ),
        },
      ]}
    />
  );
}
