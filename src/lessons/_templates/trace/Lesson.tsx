import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function TemplateTraceLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [input, setInput] = useState(
    () => (PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input,
  );
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;

  return (
    <Workbench
      stage={<p className="font-mono text-2xl">sum = {step.state.sum}</p>}
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => {
                const on = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      setActivePreset(p.id);
                      setUrlPreset(p.id);
                      setInput(p.input);
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
      ]}
    />
  );
}
