import { useEffect, useId, useMemo, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetUrlFill } from '@/components/usePresetUrlFill';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor, type Mode } from './code';
import {
  normalizeCurve,
  normalizePff,
  normalizeWs,
  PFF_LIMITS,
  simulatePff,
  simulateWs,
  WS_LIMITS,
  type CurveInput,
  type PffInput,
  type WsInput,
} from './engine';
import { PRESETS, type Preset } from './presets';
import { CurveView, PffView, WsView } from './Stage';
import { strings, type StringKey } from './strings';

const MODES: readonly Mode[] = ['curve', 'workingset', 'pff'];
const PRESET_IDS = PRESETS.map((p) => p.id);

const firstOf = <M extends Preset['mode']>(mode: M) =>
  PRESETS.find((p) => p.mode === mode) as Extract<Preset, { mode: M }>;

const parseList = (text: string): number[] =>
  text
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));

/** Text box that commits on blur / Enter / button (never on every keystroke). */
function ListField({
  label,
  values,
  onCommit,
  normalizeList,
  applyLabel,
}: {
  label: string;
  values: readonly number[];
  onCommit: (v: number[]) => void;
  /** What the simulator will keep of a typed list, to tell the learner when it changed. */
  normalizeList: (v: number[]) => readonly number[];
  applyLabel: string;
}) {
  const id = useId();
  const [text, setText] = useState(values.join(' '));
  const joined = values.join(' ');
  useEffect(() => setText(joined), [joined]);
  const adjust = useAdjustNote(joined);
  const commit = () => {
    const parsed = parseList(text);
    adjust.check(
      itemCount(text, /[\s,;]+/) !== parsed.length,
      parsed.join(' '),
      normalizeList(parsed).join(' '),
    );
    onCommit(parsed);
  };
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-xs text-muted">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="input min-w-0 flex-1 font-mono"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) commit();
          }}
        />
        <button type="button" className="btn" onClick={commit}>
          {applyLabel}
        </button>
      </div>
      {adjust.note}
    </div>
  );
}

export default function ThrashingLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const first = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  // A fixed default: deriving it from the preset would flip the view once an edit clears it.
  const [mode, setMode] = useLessonParam<Mode>('mode', PRESETS[0]!.mode, MODES);
  usePresetUrlFill((id, has) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p && !has('mode')) setMode(p.mode);
  });
  // Each mode keeps its own inputs, so each remembers the preset they came from ('' once edited).
  // ?mode= may override the preset's mode: then that mode's first preset is what is loaded.
  const [presetOf, setPresetOf] = useState<Record<Mode, string>>(() => ({
    curve: (first.mode === 'curve' ? first : firstOf('curve')).id,
    workingset: (first.mode === 'workingset' ? first : firstOf('workingset')).id,
    pff: (first.mode === 'pff' ? first : firstOf('pff')).id,
  }));
  const activePreset = presetOf[mode];
  const [curve, setCurve] = useState<CurveInput>(() =>
    structuredClone((first.mode === 'curve' ? first : firstOf('curve')).input),
  );
  const [ws, setWs] = useState<WsInput>(() =>
    structuredClone((first.mode === 'workingset' ? first : firstOf('workingset')).input),
  );
  const [pff, setPff] = useState<PffInput>(() =>
    structuredClone((first.mode === 'pff' ? first : firstOf('pff')).input),
  );
  const deltaId = useId();
  const framesId = useId();

  const wsNorm = useMemo(() => normalizeWs(ws), [ws]);
  const pffNorm = useMemo(() => normalizePff(pff), [pff]);
  const wsTrace = useMemo(() => simulateWs(wsNorm), [wsNorm]);
  const pffTrace = useMemo(() => simulatePff(pffNorm), [pffNorm]);
  const trace = mode === 'workingset' ? wsTrace : pffTrace;
  // the curve view has no steps: give it its own reset key, so coming back always restarts
  const player = usePlayer(mode === 'curve' ? 1 : trace.length, mode === 'curve' ? 'curve' : trace);
  const step = trace[Math.min(player.index, trace.length - 1)]!;

  const edit = () => {
    setPresetOf((prev) => ({ ...prev, [mode]: '' }));
    setUrlPreset(null);
  };

  const inputsPanel = (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        {PRESETS.map((p) => {
          const on = activePreset === p.id && p.mode === mode;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
              onClick={() => {
                setPresetOf((prev) => ({ ...prev, [p.mode]: p.id }));
                setUrlPreset(p.id);
                setMode(p.mode);
                if (p.mode === 'curve') setCurve(structuredClone(p.input));
                if (p.mode === 'workingset') setWs(structuredClone(p.input));
                if (p.mode === 'pff') setPff(structuredClone(p.input));
              }}
            >
              {tl(p.label)}
            </button>
          );
        })}
      </div>
      {mode === 'workingset' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label htmlFor={deltaId} className="text-xs text-muted">
                {t('in.delta')}
              </label>
              <NumberInput
                id={deltaId}
                value={wsNorm.delta}
                min={WS_LIMITS.minDelta}
                max={WS_LIMITS.maxDelta}
                onChange={(v) => {
                  edit();
                  setWs({ ...wsNorm, delta: v });
                }}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor={framesId} className="text-xs text-muted">
                {t('in.frames')}
              </label>
              <NumberInput
                id={framesId}
                value={wsNorm.frames}
                min={1}
                max={WS_LIMITS.maxFrames}
                onChange={(v) => {
                  edit();
                  setWs({ ...wsNorm, frames: v });
                }}
              />
            </div>
          </div>
          {Array.from({ length: WS_LIMITS.procs }, (_, p) => (
            <ListField
              key={p}
              label={t('in.proc', { n: p + 1 })}
              values={wsNorm.procs[p] ?? []}
              normalizeList={(v) =>
                normalizeWs({
                  ...wsNorm,
                  procs: Array.from({ length: WS_LIMITS.procs }, (_, k) =>
                    k === p ? v : (wsNorm.procs[k] ?? []),
                  ),
                }).procs[p] ?? []
              }
              applyLabel={t('in.apply')}
              onCommit={(v) => {
                edit();
                const procs = Array.from(
                  { length: WS_LIMITS.procs },
                  (_, k) => wsNorm.procs[k] ?? [],
                );
                procs[p] = v;
                setWs({ ...wsNorm, procs });
              }}
            />
          ))}
        </div>
      )}
      {mode === 'pff' && (
        <div className="flex flex-col gap-3">
          <ListField
            label={t('in.refs')}
            values={pffNorm.refs}
            normalizeList={(v) => normalizePff({ ...pffNorm, refs: v }).refs}
            applyLabel={t('in.apply')}
            onCommit={(v) => {
              edit();
              setPff({ ...pffNorm, refs: v });
            }}
          />
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['in.lower', 'lowerPct', 0, 95],
                ['in.upper', 'upperPct', 5, 100],
                [
                  'in.initial',
                  'initialFrames',
                  PFF_LIMITS.initialFrames[0],
                  PFF_LIMITS.initialFrames[1],
                ],
              ] as const
            ).map(([key, field, lo, hi]) => (
              <div key={field} className="flex flex-col gap-1">
                <span className="text-xs text-muted">{t(key as StringKey)}</span>
                <NumberInput
                  aria-label={t(key as StringKey)}
                  value={pffNorm[field]}
                  min={lo}
                  max={hi}
                  onChange={(v) => {
                    edit();
                    setPff({ ...pffNorm, [field]: v });
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('mode.label')}
            value={mode}
            onChange={(m) => {
              // The URL follows the inputs on screen: the new mode's preset, if they still are one.
              setUrlPreset(presetOf[m as Mode] || null);
              setMode(m as Mode);
            }}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
          />
          {mode === 'curve' && (
            <CurveView
              input={normalizeCurve(curve)}
              onChange={(patch) => {
                edit();
                setCurve({ ...curve, ...patch });
              }}
              t={t}
            />
          )}
          {mode === 'workingset' && (
            <WsView
              input={wsNorm}
              state={wsTrace[Math.min(player.index, wsTrace.length - 1)]!.state}
              final={wsTrace[wsTrace.length - 1]!.state}
              t={t}
            />
          )}
          {mode === 'pff' && (
            <PffView
              input={pffNorm}
              state={pffTrace[Math.min(player.index, pffTrace.length - 1)]!.state}
              final={pffTrace[pffTrace.length - 1]!.state}
              t={t}
            />
          )}
        </div>
      }
      controls={mode === 'curve' ? undefined : <Player player={player} />}
      narration={mode === 'curve' ? undefined : t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel
              code={codeFor(mode)}
              active={mode === 'curve' ? [] : step.marks}
              title={mode === 'curve' ? 'sched.c' : 'vm.c'}
            />
          ),
        },
        { id: 'inputs', label: tg('panel.inputs'), content: inputsPanel },
      ]}
    />
  );
}
