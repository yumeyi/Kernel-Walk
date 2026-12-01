import { useEffect, useId, useMemo, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import {
  MAX_OPS as BUDDY_MAX,
  formatBuddyOps,
  normalizeBuddy,
  parseBuddyOps,
  simulateBuddy,
  type BuddyInput,
} from './buddy';
import { buddyCode, slabCode } from './code';
import { BUDDY_PRESETS, SLAB_PRESETS } from './presets';
import {
  MAX_OPS as SLAB_MAX,
  formatSlabOps,
  normalizeSlab,
  parseSlabOps,
  simulateSlab,
  type SlabInput,
} from './slab';
import { BuddyStage, SlabStage } from './Stage';
import { strings } from './strings';

type Mode = 'buddy' | 'slab';
const MODES: Mode[] = ['buddy', 'slab'];
const PRESET_IDS = ['classic', 'fragmentation', 'internal', 'reap'];

export default function KernelMemoryAllocationLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [mode, setMode] = useLessonParam<Mode>('mode', 'buddy', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', 'classic', PRESET_IDS);
  const presets = mode === 'buddy' ? BUDDY_PRESETS : SLAB_PRESETS;
  const initial = (list: { id: string }[]) => list.find((p) => p.id === urlPreset) ?? list[0]!;
  const [presetId, setPresetId] = useState<string>(initial(presets).id);
  // A preset of the other mode (e.g. `?mode=buddy&preset=reap`) shows this mode's first preset,
  // so drop it from the URL too; otherwise a shared link would not match the screen.
  useEffect(() => {
    if (!presets.some((p) => p.id === urlPreset)) setUrlPreset(null);
  }, [presets, urlPreset, setUrlPreset]);
  const [buddyIn, setBuddyIn] = useState<BuddyInput>(
    () => structuredClone(initial(BUDDY_PRESETS) as (typeof BUDDY_PRESETS)[number]).input,
  );
  const [slabIn, setSlabIn] = useState<SlabInput>(
    () => structuredClone(initial(SLAB_PRESETS) as (typeof SLAB_PRESETS)[number]).input,
  );
  const buddyNorm = useMemo(() => normalizeBuddy(buddyIn), [buddyIn]);
  const slabNorm = useMemo(() => normalizeSlab(slabIn), [slabIn]);
  const buddyTrace = useMemo(() => simulateBuddy(buddyNorm), [buddyNorm]);
  const slabTrace = useMemo(() => simulateSlab(slabNorm), [slabNorm]);
  const trace = mode === 'buddy' ? buddyTrace : slabTrace;
  const player = usePlayer(trace.length, trace);
  const i = Math.min(player.index, trace.length - 1);
  const step = trace[i]!;

  const formatted = mode === 'buddy' ? formatBuddyOps(buddyNorm.ops) : formatSlabOps(slabNorm.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const adjust = useAdjustNote(formatted);
  const apply = () => {
    const parsedCount = mode === 'buddy' ? parseBuddyOps(text).length : parseSlabOps(text).length;
    adjust.check(
      itemCount(text, /[,;\n]+/) !== parsedCount,
      mode === 'buddy' ? formatBuddyOps(parseBuddyOps(text)) : formatSlabOps(parseSlabOps(text)),
      mode === 'buddy'
        ? formatBuddyOps(normalizeBuddy({ ops: parseBuddyOps(text) }).ops)
        : formatSlabOps(normalizeSlab({ ops: parseSlabOps(text) }).ops),
    );
    const next =
      mode === 'buddy'
        ? formatBuddyOps(normalizeBuddy({ ops: parseBuddyOps(text) }).ops)
        : formatSlabOps(normalizeSlab({ ops: parseSlabOps(text) }).ops);
    if (next === formatted) {
      setText(formatted);
      return;
    }
    setPresetId('');
    setUrlPreset(null);
    if (mode === 'buddy') setBuddyIn(normalizeBuddy({ ops: parseBuddyOps(text) }));
    else setSlabIn(normalizeSlab({ ops: parseSlabOps(text) }));
  };

  const ids = useMemo(
    () => [...new Set(buddyNorm.ops.flatMap((o) => (o.kind === 'alloc' ? [o.id] : [])))],
    [buddyNorm],
  );

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('mode.group')}
            value={mode}
            onChange={(id) => {
              const m = id as Mode;
              setMode(m);
              const list = m === 'buddy' ? BUDDY_PRESETS : SLAB_PRESETS;
              setPresetId(list[0]!.id);
              setUrlPreset(null);
              if (m === 'buddy') setBuddyIn(structuredClone(BUDDY_PRESETS[0]!.input));
              else setSlabIn(structuredClone(SLAB_PRESETS[0]!.input));
            }}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}`) }))}
          />
          <ScenarioTabs
            label={t('preset.label')}
            value={presetId}
            onChange={(id) => {
              setPresetId(id);
              setUrlPreset(id);
              if (mode === 'buddy')
                setBuddyIn(structuredClone(BUDDY_PRESETS.find((p) => p.id === id)!.input));
              else setSlabIn(structuredClone(SLAB_PRESETS.find((p) => p.id === id)!.input));
            }}
            scenarios={presets.map((p) => ({ id: p.id, label: tl(p.label) }))}
          />
          {mode === 'buddy' ? (
            <BuddyStage state={buddyTrace[i]!.state} t={t} ids={ids} />
          ) : (
            <SlabStage state={slabTrace[i]!.state} t={t} />
          )}
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel
              code={mode === 'buddy' ? buddyCode : slabCode}
              active={step.marks}
              title={mode === 'buddy' ? 'buddy.c' : 'slab.c'}
            />
          ),
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-1">
              <label htmlFor={opsId} className="text-xs text-muted">
                {t(mode === 'buddy' ? 'in.opsBuddy' : 'in.opsSlab', {
                  max: mode === 'buddy' ? BUDDY_MAX : SLAB_MAX,
                })}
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
