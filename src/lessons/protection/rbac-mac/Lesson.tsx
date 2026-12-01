import { useId, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetSetting } from '@/components/usePresetSetting';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code, codeMls } from './code';
import { simulate, simulateMls, type Input, type MlsInput } from './engine';
import { MlsStage } from './MlsStage';
import {
  LEVELS,
  MLS_MODELS,
  MODES,
  OBJS,
  PERMS,
  PROCS,
  type MlsModel,
  type Mode,
  type Perm,
} from './model';
import { PRESETS, type Preset } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const firstOf = <M extends Mode>(m: M) =>
  PRESETS.find((p): p is Extract<Preset, { mode: M }> => p.mode === m)!;
const sameInput = (a: object, b: object) => JSON.stringify(a) === JSON.stringify(b);

export default function RbacMacLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const named = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // A preset implies its mode; `?mode=` is written only when the mode was chosen by hand.
  const [mode, setMode] = usePresetSetting<Mode>('mode', MODES, named.mode);
  const fits = named.mode === mode;
  // a preset of the other mode (a hand-edited link) is dropped
  useLayoutEffect(() => {
    if (!fits) setUrlPreset(null);
  }, [fits, setUrlPreset]);
  const [input, setInput] = useState<Input>(() =>
    named.mode === 'te' && fits ? named.input : firstOf('te').input,
  );
  const [mlsInput, setMlsInput] = useState<MlsInput>(() =>
    named.mode === 'mls' && fits ? named.input : firstOf('mls').input,
  );
  // A preset is active exactly when the inputs on screen are its own.
  const activePreset =
    PRESETS.find((p) => p.mode === mode && sameInput(p.input, mode === 'te' ? input : mlsInput))
      ?.id ?? '';
  const teTrace = useMemo(() => simulate(input), [input]);
  const mlsTrace = useMemo(() => simulateMls(mlsInput), [mlsInput]);
  const trace = mode === 'te' ? teTrace : mlsTrace;
  const player = usePlayer(trace.length, trace);
  const index = Math.min(player.index, trace.length - 1);
  const teStep = teTrace[Math.min(index, teTrace.length - 1)]!;
  const mlsStep = mlsTrace[Math.min(index, mlsTrace.length - 1)]!;
  const step = mode === 'te' ? teStep : mlsStep;
  // Prose names the permission in the reader's language; the quoted TE rule keeps policy syntax.
  // MLS steps carry level numbers, named here in the model's vocabulary.
  const narrationParams = (p: typeof step.narration.params) => {
    if (!p) return p;
    const out: Record<string, string | number | readonly (string | number)[]> = { ...p };
    if (typeof p.perm === 'string') out.perm = t(`perm.${p.perm}` as StringKey);
    if (mode === 'mls')
      for (const k of ['subj', 'obj'] as const)
        if (typeof p[k] === 'number')
          out[k] = t(`level.${mlsStep.state.model}.${p[k]}` as StringKey);
    return out;
  };
  const procId = useId();
  const objId = useId();
  const permId = useId();
  const modelId = useId();
  const subjId = useId();
  const mlsObjId = useId();
  const mlsPermId = useId();

  const edit = (next: Input) => {
    setUrlPreset(null);
    setMode('te', false);
    setInput(next);
  };
  const editMls = (patch: Partial<MlsInput>) => {
    setUrlPreset(null);
    setMode('mls', false);
    setMlsInput({ ...mlsInput, ...patch });
  };
  const load = (p: Preset) => {
    setUrlPreset(p.id);
    setMode(p.mode, true);
    if (p.mode === 'te') setInput(p.input);
    else setMlsInput(p.input);
  };
  const field = (id: string, label: StringKey, select: ReactNode) => (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {t(label)}
      </label>
      {select}
    </div>
  );
  const levels = Array.from({ length: LEVELS }, (_, n) => n);

  const mlsControls = (
    <div className="flex flex-wrap items-end gap-3">
      {field(
        modelId,
        'mls.model',
        <select
          id={modelId}
          className="input w-64 max-w-full"
          value={mlsInput.model}
          onChange={(e) => editMls({ model: e.target.value as MlsModel })}
        >
          {MLS_MODELS.map((m) => (
            <option key={m} value={m}>
              {t(`mls.model.${m}`)}
            </option>
          ))}
        </select>,
      )}
      {field(
        subjId,
        'mls.subj',
        <select
          id={subjId}
          className="input w-40 max-w-full"
          value={mlsInput.subj}
          onChange={(e) => editMls({ subj: Number(e.target.value) })}
        >
          {levels.map((n) => (
            <option key={n} value={n}>
              {t(`level.${mlsInput.model}.${n}` as StringKey)}
            </option>
          ))}
        </select>,
      )}
      {field(
        mlsObjId,
        'mls.obj',
        <select
          id={mlsObjId}
          className="input w-40 max-w-full"
          value={mlsInput.obj}
          onChange={(e) => editMls({ obj: Number(e.target.value) })}
        >
          {levels.map((n) => (
            <option key={n} value={n}>
              {t(`level.${mlsInput.model}.${n}` as StringKey)}
            </option>
          ))}
        </select>,
      )}
      {field(
        mlsPermId,
        'req.perm',
        <select
          id={mlsPermId}
          className="input w-28"
          value={mlsInput.perm}
          onChange={(e) => editMls({ perm: e.target.value as Perm })}
        >
          {PERMS.map((p) => (
            <option key={p} value={p}>
              {t(`perm.${p}` as StringKey)}
            </option>
          ))}
        </select>,
      )}
    </div>
  );

  const teControls = (
    <div className="flex flex-wrap items-end gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor={procId} className="text-xs text-muted">
          {t('req.proc')}
        </label>
        <select
          id={procId}
          className="input w-64 max-w-full"
          value={input.proc}
          onChange={(e) => edit({ ...input, proc: e.target.value })}
        >
          {PROCS.map((p) => (
            <option key={p.id} value={p.id}>
              {tl(p.label)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={objId} className="text-xs text-muted">
          {t('req.obj')}
        </label>
        <select
          id={objId}
          className="input w-56 max-w-full"
          value={input.obj}
          onChange={(e) => edit({ ...input, obj: e.target.value })}
        >
          {OBJS.map((o) => (
            <option key={o.id} value={o.id}>
              {tl(o.label)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={permId} className="text-xs text-muted">
          {t('req.perm')}
        </label>
        <select
          id={permId}
          className="input w-28"
          value={input.perm}
          onChange={(e) => edit({ ...input, perm: e.target.value as Perm })}
        >
          {PERMS.map((p) => (
            <option key={p} value={p}>
              {t(`perm.${p}` as StringKey)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const stage = (
    <div className="flex flex-col gap-3">
      <ScenarioTabs
        label={t('mode.label')}
        value={mode}
        onChange={(m) => load(firstOf(m as Mode))}
        scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}`) }))}
      />
      {mode === 'te' ? teControls : mlsControls}
      {mode === 'te' ? (
        <Stage state={teStep.state} t={t} />
      ) : (
        <MlsStage state={mlsStep.state} t={t} />
      )}
    </div>
  );

  return (
    <Workbench
      stage={stage}
      controls={<Player player={player} />}
      narration={t(step.narration.key, narrationParams(step.narration.params))}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content:
            mode === 'te' ? (
              <CodePanel code={code} active={step.marks} title="policy.te" lang="plain" />
            ) : (
              <CodePanel code={codeMls} active={step.marks} title="mls.policy" lang="plain" />
            ),
        },
        {
          id: 'presets',
          label: t('panel.presets'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.filter((p) => p.mode === mode).map((p) => {
                const on = activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => load(p)}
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
