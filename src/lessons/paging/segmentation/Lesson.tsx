import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { normalize, simulate, type SegInput } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function SegmentationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [presetLoads, setPresetLoads] = useState(0);
  const [input, setInput] = useState<SegInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('preset.label')}
            value={presetId}
            onChange={(id) => {
              const p = PRESETS.find((x) => x.id === id)!;
              setPresetId(id);
              setUrlPreset(id);
              setInput(structuredClone(p.input));
              setPresetLoads((k) => k + 1);
            }}
            scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
          />
          <Stage input={norm} state={step.state} prev={prevState(trace, player.index)} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="mmu.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            // a fresh panel per preset load: segments remembered for the last preset do not leak
            <InputsPanel
              key={presetLoads}
              input={input}
              onChange={(next) => {
                setPresetId('');
                setUrlPreset(null);
                setInput(next);
              }}
              t={t}
            />
          ),
        },
      ]}
    />
  );
}
