import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { itemCount, useAdjustNote } from '@/components/useAdjustNote';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { formatOps, MAX_OPS, normalize, parseOps, simulate, type CowInput } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function CopyOnWriteLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const opsId = useId();
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState<string>(urlPreset);
  const [input, setInput] = useState<CowInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      const before = trace[i - 1]?.state;
      if (!before || before.stage !== 'access' || before.op?.kind !== 'access') return null;
      const st = trace[i]!.state;
      let answer: string | null = null;
      if (st.stage === 'ok') answer = 'ok';
      else if (st.stage === 'zero-fault') answer = 'zero';
      else if (st.stage === 'cow-fault') {
        answer = trace[i + 1]?.state.stage === 'segv' ? 'segv' : 'cow';
      }
      if (!answer) return null;
      return {
        prompt: t('predict.q', {
          pid: before.op.pid,
          rw: before.op.write ? t('predict.write') : t('predict.read'),
          p: before.op.page,
        }),
        options: [
          { id: 'ok', label: t('predict.ok') },
          { id: 'zero', label: t('predict.zero') },
          { id: 'cow', label: t('predict.cow') },
          { id: 'segv', label: t('predict.segv') },
        ],
        answer,
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        switch (s.state.stage) {
          case 'fork':
            return [{ index, tone: 'accent', label: t('mark.fork') }];
          case 'zero-fault':
            return [{ index, tone: 'warn', label: t('mark.zero') }];
          case 'cow-fault':
            return [{ index, tone: 'warn', label: t('mark.cow') }];
          case 'copied':
            return [{ index, tone: 'accent', label: t('mark.copy') }];
          case 'segv':
            return [{ index, tone: 'err', label: t('pt.segv') }];
          case 'oom':
            return [{ index, tone: 'err', label: 'OOM' }];
          default:
            return [];
        }
      }),
    [trace, t],
  );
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
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="cow.c" />,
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
