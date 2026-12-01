import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { PhaseRail } from '@/components/PhaseRail';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { railItems, usePhaseJump } from '@/components/usePhaseJump';
import { usePlayer } from '@/components/usePlayer';
import { InlineCode } from '@/components/InlineCode';
import { Workbench } from '@/components/Workbench';
import { CODE, FILE } from './code';
import { PHASES, SCENARIOS, SIGNALS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function SignalsLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'default', SCENARIOS);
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
          id: 'table',
          label: t('panel.table'),
          content: (
            <div className="flex flex-col gap-2">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('tbl.name')}</th>
                    <th className="py-1 pr-2 font-medium">{t('tbl.num')}</th>
                    <th className="py-1 pr-2 font-medium">{t('tbl.action')}</th>
                    <th className="py-1 font-medium">{t('tbl.catch')}</th>
                  </tr>
                </thead>
                <tbody>
                  {SIGNALS.map((s) => (
                    <tr key={s.name} className="border-t border-border/60">
                      <th scope="row" className="py-1.5 pr-2 text-left font-mono font-normal">
                        {s.name}
                      </th>
                      <td className="py-1.5 pr-2 font-mono">{s.num}</td>
                      <td className="py-1.5 pr-2">{t(`action.${s.action}` as StringKey)}</td>
                      <td className="py-1.5">{t(s.catchable ? 'yes' : 'no')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-xs text-muted">
                <InlineCode text={t('note.src')} />
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}
