import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { normalize, simulate, type PagingInput } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function PagingTranslationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<PagingInput>(() =>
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
          <PresetStrip
            label={tg('panel.presets')}
            items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            active={presetId}
            onSelect={(id) => {
              const p = PRESETS.find((x) => x.id === id);
              if (p) {
                setPresetId(p.id);
                setUrlPreset(p.id);
                setInput(structuredClone(p.input));
              }
            }}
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
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const on = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                      onClick={() => {
                        setPresetId(p.id);
                        setUrlPreset(p.id);
                        setInput(structuredClone(p.input));
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              <InputsPanel
                input={norm}
                raw={input}
                onChange={(next) => {
                  setPresetId('');
                  setUrlPreset(null);
                  setInput(next);
                }}
                t={t}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
