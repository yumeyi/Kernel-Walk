import { useEffect, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  LIMITS,
  MAX_OPS,
  MAX_PROCS,
  MODES,
  NAMES,
  formatOps,
  normalize,
  parseOps,
  simulate,
  type Mode,
  type SwapInput,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
type Base = Omit<SwapInput, 'mode'>;

export default function SwappingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [mode, setMode] = useLessonParam<Mode>('mode', 'process', MODES);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [base, setBase] = useState<Base>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const input = useMemo(() => normalize({ ...base, mode }), [base, mode]);
  const trace = useMemo(() => simulate(input), [input]);
  const player = usePlayer(trace.length, trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  const formatted = formatOps(input.ops);
  const [text, setText] = useState(formatted);
  useEffect(() => setText(formatted), [formatted]);
  const edit = (patch: Partial<Base>) => {
    const next = normalize({ ...input, ...patch });
    const same = (a: unknown[], b: unknown[]) => a.join() === b.join();
    // NumberInput reports every blur; a blur without a change must keep the preset and the URL.
    if (
      next.ram === input.ram &&
      next.rate === input.rate &&
      same(next.sizes, input.sizes) &&
      same(next.ops, input.ops)
    )
      return;
    setPresetId('');
    setUrlPreset(null);
    setBase({ ram: next.ram, rate: next.rate, sizes: next.sizes, ops: next.ops });
  };
  const apply = () => {
    const ops = parseOps(text);
    if (formatOps(normalize({ ...input, ops }).ops) === formatted) {
      setText(formatted);
      return;
    }
    edit({ ops });
  };
  const setSize = (i: number, v: number) =>
    edit({ sizes: input.sizes.map((s, j) => (j === i ? v : s)) });

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.group')}
        value={mode}
        onChange={(m) => setMode(m as Mode)}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
      />
      <ScenarioTabs
        label={t('preset.label')}
        value={presetId}
        onChange={(id) => {
          const p = PRESETS.find((x) => x.id === id)!;
          setPresetId(id);
          setUrlPreset(id);
          setBase(structuredClone(p.input));
        }}
        scenarios={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
      />
      <Stage state={step.state} t={t} />
    </div>
  );

  const inputs = (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.ram')}</span>
        <NumberInput
          aria-label={t('in.ram')}
          value={input.ram}
          min={LIMITS.ram[0]}
          max={LIMITS.ram[1]}
          onChange={(v) => edit({ ram: v })}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        <span className="label">{t('in.rate')}</span>
        <NumberInput
          aria-label={t('in.rate')}
          value={input.rate}
          min={LIMITS.rate[0]}
          max={LIMITS.rate[1]}
          onChange={(v) => edit({ rate: v })}
        />
      </label>
      <div>
        <p className="label mb-1.5">{t('in.sizes')}</p>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {input.sizes.map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-6 font-mono text-sm font-semibold">{NAMES[i]}</span>
              <NumberInput
                aria-label={t('in.size', { p: NAMES[i]! })}
                className="input w-24 font-mono"
                value={s}
                min={LIMITS.size[0]}
                max={LIMITS.size[1]}
                onChange={(v) => setSize(i, v)}
              />
              <button
                type="button"
                className="btn px-2 text-xs"
                disabled={input.sizes.length <= 1 || i !== input.sizes.length - 1}
                aria-label={t('in.remove', { p: NAMES[i]! })}
                onClick={() => edit({ sizes: input.sizes.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn mt-2 text-xs"
          disabled={input.sizes.length >= MAX_PROCS}
          onClick={() => edit({ sizes: [...input.sizes, 30] })}
        >
          {t('in.add')}
        </button>
      </div>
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
          content: <CodePanel code={code} active={step.marks} title="swap.c" />,
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputs },
      ]}
    />
  );
}
