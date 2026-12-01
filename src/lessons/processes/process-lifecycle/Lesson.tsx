import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { NumberSlider } from '@/components/NumberSlider';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { CODE, FILE, loopCode } from './code';
import { LIMITS, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const N_VALUES = [0, 1, 2, 3, 4] as const;

export default function ProcessLifecycleLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [scenario, setScenario] = useLessonParam<ScenarioId>('scenario', 'loop', SCENARIOS);
  const [nStr, setNStr] = useLessonParam('n', '2', N_VALUES.map(String));
  const n = Number(nStr);
  const trace = useMemo(() => simulate(scenario, n), [scenario, n]);
  const code = useMemo(() => (scenario === 'loop' ? loopCode(n) : CODE[scenario]), [scenario, n]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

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
          {scenario === 'loop' && (
            <NumberSlider
              label={t('in.loop')}
              value={n}
              min={0}
              max={LIMITS.maxLoop}
              integer
              onChange={(v) => setNStr(String(v))}
            />
          )}
          <Stage
            state={step.state}
            prev={prevState(trace, player.index)}
            scenario={scenario}
            n={n}
            t={t}
          />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title={FILE[scenario]} />,
        },
        {
          id: 'facts',
          label: t('panel.compare'),
          content: (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-sm">
              {([1, 2, 3, 4, 5, 6] as const).map((i) => (
                <li key={i}>{t(`facts.${i}` as StringKey)}</li>
              ))}
            </ul>
          ),
        },
      ]}
    />
  );
}
