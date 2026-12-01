import { useEffect, useId, useMemo, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { formatOps, MAX_OPS, normalize, parseOps, simulate, type MapInput } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function MemoryMappedFilesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<MapInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const formatted = formatOps(norm.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const adjust = useAdjustNote(formatted);
  const apply = () => {
    const parsed = parseOps(text);
    const next = normalize({ ops: parsed });
    adjust.check(
      itemCount(text, /[,;\n]+/) !== parsed.length,
      formatOps(parsed),
      formatOps(next.ops),
    );
    // Same operations (only spacing or ignored junk differs): keep the preset, just tidy the box.
    if (formatOps(next.ops) === formatted) {
      setText(formatted);
      return;
    }
    setPresetId('');
    setUrlPreset(null);
    setInput(next);
  };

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
            }}
            scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
          />
          <Stage state={step.state} prev={prevState(trace, player.index)} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="mmap.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-1">
              <label htmlFor={opsId} className="text-xs text-muted">
                {t('in.ops', { max: MAX_OPS })}
              </label>
              <div className="flex gap-2">
                <input
                  id={opsId}
                  className="input min-w-0 flex-1 font-mono"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onBlur={apply}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) apply();
                  }}
                />
                <button type="button" className="btn" onClick={apply}>
                  {t('in.apply')}
                </button>
              </div>
              {adjust.note}
            </div>
          ),
        },
      ]}
    />
  );
}
