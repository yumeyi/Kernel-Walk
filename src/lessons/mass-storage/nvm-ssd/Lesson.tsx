import { useEffect, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player, type PlayerMarker } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { formatOps, MAX_OPS, normalize, parseOps, simulate, type SsdInput } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function NvmSsdLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<SsdInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (s.state.stage === 'gc') {
          return [{ index, tone: 'warn', label: t('mark.gc') }];
        }
        if (s.state.stage === 'erase') {
          return [{ index, tone: 'accent', label: t('mark.erase') }];
        }
        return [];
      }),
    [trace, t],
  );
  const formatted = formatOps(norm.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const apply = () => {
    const next = normalize({ ...norm, ops: parseOps(text) });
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
            label={t('wear.group')}
            value={norm.wear ? 'on' : 'off'}
            onChange={(id) => {
              const next = { ...norm, wear: id === 'on' };
              setInput(next);
              // Keep the preset highlight when the new combination is itself a preset.
              const match = PRESETS.find(
                (p) => p.input.wear === next.wear && formatOps(p.input.ops) === formatOps(next.ops),
              );
              setPresetId(match?.id ?? '');
              setUrlPreset(match?.id ?? null);
            }}
            scenarios={[
              { id: 'on', label: t('wear.on') },
              { id: 'off', label: t('wear.off') },
            ]}
          />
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
          <Stage state={step.state} t={t} />
        </div>
      }
      controls={<Player player={player} markers={markers} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="ftl.c" />,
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
            </div>
          ),
        },
      ]}
    />
  );
}
