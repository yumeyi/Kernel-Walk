import { useEffect, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  DISK_RANGE,
  LEVELS,
  MAX_OPS,
  formatOps,
  normalize,
  parseOps,
  simulate,
  type Level,
  type RaidInput,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const DISK_COUNTS = [...new Set(Object.values(DISK_RANGE).flat())].map(String);

export default function RaidLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  // Level and disk count are URL parameters; changing them keeps the preset's operations, and the
  // preset is shown as active only with its own level and disks.
  const [urlLevel, setUrlLevel] = useLessonParam<'' | Level>('level', '', ['', ...LEVELS]);
  const [urlDisks, setUrlDisks] = useLessonParam('disks', '', ['', ...DISK_COUNTS]);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<RaidInput>(() => {
    const base = structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input);
    return {
      ...base,
      level: urlLevel || base.level,
      disks: urlDisks ? Number(urlDisks) : base.disks,
    };
  });
  const norm = useMemo(() => normalize(input), [input]);
  const lit = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p || id !== presetId) return false;
    const own = normalize(p.input);
    return own.level === norm.level && own.disks === norm.disks;
  };
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  const formatted = formatOps(norm.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  // `input.ops` keeps the operations as given (preset or typed); only `norm` clamps them to the
  // array on screen. Switching to a smaller array and back restores them, and a clamp is shown
  // instead of silently rewriting the scenario (Fix16 L-U17-03).
  const clamped = formatOps(norm.ops) !== formatOps(input.ops);
  const change = (patch: Partial<RaidInput>) => {
    const raw = { ...input, ...patch };
    const next = normalize(raw);
    const opsChanged = formatOps(raw.ops) !== formatOps(input.ops);
    if (next.level === norm.level && next.disks === norm.disks && !opsChanged) return;
    if (opsChanged) {
      setPresetId('');
      setUrlPreset(null);
    }
    setUrlLevel(next.level);
    setUrlDisks(String(next.disks));
    setInput({ ...raw, level: next.level, disks: next.disks });
  };
  const apply = () => {
    const ops = parseOps(text);
    change({ ops });
    // Always show what the simulation really uses (ignored tokens vanish, values clamp).
    setText(formatOps(normalize({ ...input, ops }).ops));
  };
  const setLevel = (level: Level) => {
    // keep the disk count if the new level allows it, else the preset's own count, else the least
    const own = PRESETS.find((p) => p.id === presetId)?.input.disks;
    const range = DISK_RANGE[level];
    change({
      level,
      disks: range.includes(norm.disks)
        ? norm.disks
        : own !== undefined && range.includes(own)
          ? own
          : range[0]!,
    });
  };

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('preset.label')}
        value={lit(presetId) ? presetId : ''}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setUrlLevel(null);
          setUrlDisks(null);
          setInput(structuredClone(p.input));
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <ScenarioTabs
        label={t('level.group')}
        value={norm.level}
        onChange={(id) => setLevel(id as Level)}
        scenarios={LEVELS.map((l) => ({ id: l, label: t(`level.${l}` as StringKey) }))}
      />
      {DISK_RANGE[norm.level].length > 1 && (
        <ScenarioTabs
          label={t('in.disks')}
          value={String(norm.disks)}
          onChange={(id) => change({ disks: Number(id) })}
          scenarios={DISK_RANGE[norm.level].map((n) => ({ id: String(n), label: String(n) }))}
        />
      )}
      {clamped && <p className="m-0 text-xs text-warn">{t('in.clamped')}</p>}
      <Stage state={step.state} t={t} />
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3">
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
        {clamped && <p className="m-0 text-xs text-warn">{t('in.clamped')}</p>}
      </div>
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, {
        ...step.narration.params,
        ...(step.narration.key === 'step.start'
          ? { level: t(`level.${norm.level}` as StringKey) }
          : {}),
      })}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="raid.c" />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
      ]}
    />
  );
}
