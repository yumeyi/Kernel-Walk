import { useCallback, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { prevState } from '@/components/delta';
import { Player, type PlayerMarker } from '@/components/Player';
import { PredictPanel } from '@/components/PredictPanel';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { usePredict, type PredictQuestion } from '@/components/usePredict';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { normalize, simulate, type BankerInput } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function BankersAlgorithmLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<BankerInput>(() =>
    structuredClone((PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!).input),
  );
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm), [norm]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const [predictOn, setPredictOn] = useState(false);
  const questionFor = useCallback(
    (i: number): PredictQuestion | null => {
      const st = trace[i]!.state;
      if (st.candidate === null || st.candidateOk === null) return null;
      return {
        prompt: t('predict.q', { n: st.candidate }),
        options: [
          { id: 'yes', label: t('predict.yes') },
          { id: 'no', label: t('predict.no') },
        ],
        answer: st.candidateOk ? 'yes' : 'no',
      };
    },
    [trace, t],
  );
  const predict = usePredict(player, predictOn, questionFor, trace);
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        if (s.narration.key === 'req.pretend') {
          return [{ index, tone: 'warn', label: t('marker.pretend') }];
        }
        const v = s.state.verdict;
        if (!v) return [];
        const tone =
          v === 'safe' || v === 'granted' ? 'ok' : v === 'denied-unavailable' ? 'warn' : 'err';
        return [{ index, tone, label: t(`verdict.${v}` as StringKey) }];
      }),
    [trace, t],
  );

  return (
    <Workbench
      stage={<Stage state={step.state} prev={prevState(trace, player.index)} t={t} />}
      controls={<Player player={predict.controls} markers={markers} />}
      notice={<PredictPanel predict={predict} enabled={predictOn} onToggle={setPredictOn} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} title="banker.c" />,
        },
        {
          id: 'inputs',
          label: tg('panel.inputs'),
          content: (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const on = presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                      onClick={() => {
                        setPresetId(p.id);
                        setUrlPreset(p.id);
                        setInput(structuredClone(p.input));
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              <InputsPanel
                input={norm}
                onChange={(next) => {
                  setPresetId('');
                  setUrlPreset(null);
                  setInput(next);
                }}
                t={t}
              />
            </div>
          ),
        },
      ]}
    />
  );
}
