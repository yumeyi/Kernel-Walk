import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player, type PlayerMarker } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { normalize, RECOVERY, simulate, type DetInput, type Recovery } from './engine';
import { InputsPanel } from './InputsPanel';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function DeadlockDetectionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [presetId, setPresetId] = useState(urlPreset);
  const [input, setInput] = useState<DetInput>(() => structuredClone(initial.input));
  const [recovery, setRecovery] = useState<Recovery>(initial.recovery);
  const norm = useMemo(() => normalize(input), [input]);
  const trace = useMemo(() => simulate(norm, recovery), [norm, recovery]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const markers = useMemo(
    () =>
      trace.flatMap((s, index): PlayerMarker[] => {
        const prev = trace[index - 1]?.state;
        // the final verdict wins: aborting every deadlocked process at once also recovers
        if (s.state.verdict === 'free' || s.state.verdict === 'recovered') {
          return [{ index, tone: 'ok', label: t(`verdict.${s.state.verdict}` as StringKey) }];
        }
        if (prev && s.state.aborted.length > prev.aborted.length) {
          // abortAll recovers at once (handled above); every other abort aborts one victim
          return [
            { index, tone: 'warn', label: t('marker.victim', { n: s.state.aborted.at(-1)! }) },
          ];
        }
        if (s.state.verdict === 'deadlock') {
          return [{ index, tone: 'err', label: t('verdict.deadlock') }];
        }
        return [];
      }),
    [trace, t],
  );

  const edited = () => {
    setPresetId('');
    setUrlPreset(null);
  };

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('rec.label')}
            value={recovery}
            onChange={(r) => {
              edited();
              setRecovery(r as Recovery);
            }}
            scenarios={RECOVERY.map((r) => ({ id: r, label: t(`mode.${r}` as StringKey) }))}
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
          content: <CodePanel code={code} active={step.marks} title="detect.c" />,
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
                        setRecovery(p.recovery);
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
                  edited();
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
