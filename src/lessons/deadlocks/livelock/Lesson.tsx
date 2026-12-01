import { useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { LIMITS, MODES, normalizeSeed, simulate, type Mode } from './engine';
import { PRESETS } from './presets';
import { Locks, Results, Timeline } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LivelockLesson() {
  const { t: tg, tl, locale } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [mode, setMode] = useState<Mode>(initial.mode);
  const [seed, setSeed] = useState(initial.seed);
  const seedId = useId();

  const trace = useMemo(() => simulate(mode, seed), [mode, seed]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const final = trace[trace.length - 1]!.state;
  const failures = step.state.threads[0].failures + step.state.threads[1].failures;

  const edit = () => {
    setActivePreset('');
    setUrlPreset(null);
  };

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            label={t('mode.label')}
            value={mode}
            onChange={(m) => {
              edit();
              setMode(m as Mode);
            }}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
          />
          <Timeline state={step.state} total={final.history.length} t={t} />
          <Locks state={step.state} t={t} />
          <Results state={step.state} failures={failures} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={
        // Both threads act in every tick: narrate each of them, not just the main event.
        step.state.events.length > 1
          ? t('tick.events', {
              tick: step.state.tick - 1,
              events: step.state.events
                .map((e) => t(`do.${e.key.slice(3)}` as StringKey, { who: e.who }))
                // Chinese sentences end in 。 and take no space after it (L-deadlocks-11)
                .join(locale === 'zh-TW' ? '' : ' '),
            })
          : t(step.narration.key, step.narration.params)
      }
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor()} active={step.marks} title="backoff.c" />,
        },
        {
          id: 'inputs',
          label: t('panel.model'),
          content: (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                {PRESETS.map((p) => {
                  const on = activePreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={on}
                      className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                      onClick={() => {
                        setActivePreset(p.id);
                        setUrlPreset(p.id);
                        setMode(p.mode);
                        setSeed(p.seed);
                      }}
                    >
                      {tl(p.label)}
                    </button>
                  );
                })}
              </div>
              {mode === 'random' && (
                <div className="flex flex-col gap-1">
                  <label htmlFor={seedId} className="text-xs text-muted">
                    {t('seed.label')}
                  </label>
                  <NumberInput
                    id={seedId}
                    value={seed}
                    min={0}
                    max={LIMITS.maxSeed}
                    onChange={(v) => {
                      edit();
                      setSeed(normalizeSeed(v));
                    }}
                  />
                </div>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}
