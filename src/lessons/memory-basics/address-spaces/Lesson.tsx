import { useEffect, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { NumberInput } from '@/components/NumberInput';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  LIMITS,
  Q_START,
  formatOps,
  MAX_OPS,
  normalize,
  parseOps,
  simulate,
  type MmuInput,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function AddressSpacesLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<MmuInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const formatted = formatOps(norm.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const edit = (patch: Partial<MmuInput>) => {
    const next = normalize({ ...norm, ...patch });
    if (next.base === norm.base && next.limit === norm.limit) return; // blur without a change
    setPresetId('');
    setUrlPreset(null);
    setInput({ ...norm, ...next });
  };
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
            <div className="flex flex-col gap-3">
              <label className="flex flex-col gap-1 text-sm">
                <span className="label">{t('in.base')}</span>
                <NumberInput
                  aria-label={t('in.base')}
                  value={norm.base}
                  min={LIMITS.base[0]}
                  max={Q_START - norm.limit}
                  onChange={(v) => edit({ base: v })}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                <span className="label">{t('in.limit')}</span>
                <NumberInput
                  aria-label={t('in.limit')}
                  value={norm.limit}
                  min={LIMITS.limit[0]}
                  max={LIMITS.limit[1]}
                  onChange={(v) => edit({ limit: v })}
                />
              </label>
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
