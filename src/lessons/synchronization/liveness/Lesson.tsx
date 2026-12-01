import { useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { useLessonParam } from '@/components/useLessonParam';
import { usePlayer } from '@/components/usePlayer';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import { metrics, SCENARIOS, simulate, type ScenarioId } from './engine';
import { PRESETS } from './presets';
import { EventList, Results, Timeline } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LivenessLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset, setUrlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [activePreset, setActivePreset] = useState(urlPreset);
  const [scenario, setScenario] = useState<ScenarioId>(initial.scenario);
  const [fix, setFix] = useState(initial.fix);

  const trace = useMemo(() => simulate(scenario, fix), [scenario, fix]);
  const player = usePlayer(trace.length, trace);
  const step = trace[player.index]!;
  const final = trace[trace.length - 1]!.state;
  const m = useMemo(() => metrics(scenario, trace), [scenario, trace]);

  // Every scenario × fix combination is one of the presets: keep the URL and the strip on it, so
  // switching tabs, a reload and a shared link all show the same run.
  const choose = (sc: ScenarioId, fx: boolean) => {
    const p = PRESETS.find((x) => x.scenario === sc && x.fix === fx);
    setScenario(sc);
    setFix(fx);
    setActivePreset(p?.id ?? '');
    setUrlPreset(p?.id ?? null);
  };

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              label={t('scenario.label')}
              value={scenario}
              onChange={(s) => {
                choose(s as ScenarioId, false);
              }}
              scenarios={SCENARIOS.map((s) => ({ id: s, label: t(`scenario.${s}` as StringKey) }))}
            />
            <ScenarioTabs
              label={t('fix.label')}
              value={fix ? 'on' : 'off'}
              onChange={(v) => {
                choose(scenario, v === 'on');
              }}
              scenarios={[
                { id: 'off', label: t(`fix.off.${scenario}` as StringKey) },
                { id: 'on', label: t(`fix.on.${scenario}` as StringKey) },
              ]}
            />
          </div>
          <Timeline id={scenario} state={step.state} total={final.history.length} t={t} />
          <EventList state={step.state} t={t} />
          <Results id={scenario} fix={fix} state={step.state} final={final} m={m} t={t} />
        </div>
      }
      controls={<Player player={player} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(scenario)} active={step.marks} title="sched.c" />,
        },
        {
          id: 'presets',
          label: tg('panel.presets'),
          content: (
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
                      setScenario(p.scenario);
                      setFix(p.fix);
                    }}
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
