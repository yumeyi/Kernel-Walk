import { useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { simulate, STRUCTURES, type Structure } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

export default function DirectoryStructuresLesson() {
  const { t: tg } = useI18n();
  const t = useLessonStrings(strings);
  const [structure, setStructure] = useLessonParam<Structure>('preset', 'single', STRUCTURES);
  const scenario = PRESETS.find((p) => p.id === structure) ?? PRESETS[0]!;
  const trace = useMemo(() => simulate(scenario.id, scenario.ops), [scenario]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('structure.label')}
        value={structure}
        onChange={(s) => setStructure(s as Structure)}
        scenarios={STRUCTURES.map((s) => ({ id: s, label: t(`structure.${s}` as StringKey) }))}
      />
      <Stage state={step.state} t={t} />
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="pathwalk.c" />,
        },
        {
          id: 'compare',
          label: t('panel.compare'),
          content: (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-1 pr-2 font-medium">{t('cmp.structure')}</th>
                    <th className="py-1 pr-2 font-medium">{t('cmp.names')}</th>
                    <th className="py-1 pr-2 font-medium">{t('cmp.share')}</th>
                    <th className="py-1 font-medium">{t('cmp.delete')}</th>
                  </tr>
                </thead>
                <tbody>
                  {STRUCTURES.map((s) => (
                    <tr key={s} className="border-t border-border/60 align-top">
                      <th scope="row" className="py-1.5 pr-2 text-left font-semibold">
                        {t(`cmp.${s}` as StringKey)}
                      </th>
                      <td className="py-1.5 pr-2">{t(`cmp.${s}.names` as StringKey)}</td>
                      <td className="py-1.5 pr-2">{t(`cmp.${s}.share` as StringKey)}</td>
                      <td className="py-1.5">{t(`cmp.${s}.delete` as StringKey)}</td>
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
