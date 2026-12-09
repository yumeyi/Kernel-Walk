import { useCallback, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ThreadSwimlane } from '@/components/ThreadSwimlane';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetSetting } from '@/components/usePresetSetting';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  explore,
  LIMITS,
  ROUNDS,
  SCENARIOS,
  simulate,
  type Action,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function AtomicInstructionsLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [scenario, setScenario] = usePresetSetting<ScenarioId>(
    'scenario',
    SCENARIOS,
    initial.scenario,
  );
  const [panel, setPanel] = useState('code');

  const sim = useCallback((list: readonly Action[]) => simulate(list, scenario), [scenario]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.scenario === scenario),
    manualKeys: ['scenario'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const result = useMemo(() => (panel === 'verify' ? explore(scenario) : null), [panel, scenario]);

  const load = (
    sc: ScenarioId,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setScenario(sc, presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (thread: number) => log.dispatch({ thread });

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            ignoreActive
            label={t('scenario.label')}
            value={scenario}
            onChange={(s) => {
              load(s as ScenarioId, []);
            }}
            scenarios={SCENARIOS.map((s) => ({ id: s, label: t(`scenario.${s}` as StringKey) }))}
          />
          <Stage id={scenario} state={step.state} t={t} onStep={dispatch} full={full} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={player.index === 0} onClick={log.undo}>
              {t('act.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={actions.length === 0}
              onClick={() => {
                load(scenario, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
          <ThreadSwimlane
            lanes={[0, 1, 2].map((idx) => ({
              id: String(idx),
              label: `T${idx + 1}`,
              colorIdx: idx,
            }))}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const st = tr?.state;
              const newlyViolated = Boolean(st?.violated && !log.trace[i]?.state.violated);
              const inCs = st?.inside[a.thread] === 'cs';
              const spin = st?.threads[a.thread]?.spinning ?? false;
              const done = (st?.threads[a.thread]?.iter ?? 0) >= ROUNDS;
              // leaving the critical section is an exit, as in Software Solutions (S-U09-01)
              const left = log.trace[i]?.state.inside[a.thread] === 'cs' && !inCs;
              return {
                laneId: String(a.thread),
                label: tg(
                  newlyViolated
                    ? 'swimlane.cell.violation'
                    : inCs
                      ? 'swimlane.cell.cs'
                      : spin
                        ? 'swimlane.cell.spin'
                        : left
                          ? 'swimlane.cell.exit'
                          : done
                            ? 'swimlane.cell.done'
                            : 'swimlane.cell.step',
                ),
                tone: newlyViolated ? 'err' : spin ? 'warn' : inCs ? 'ok' : 'normal',
                title: tr ? t(tr.narration.key as StringKey, tr.narration.params) : undefined,
              };
            })}
            activeStep={player.index}
            onSeek={player.seek}
          />
        </div>
      }
      controls={<Player player={player} />}
      notice={<ActionLogNotice log={log} limit={LIMITS.maxActions} />}
      narration={t(step.narration.key as StringKey, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={codeFor(scenario)} active={step.marks} title="lock.c" />,
        },
        {
          id: 'presets',
          label: tg('panel.presets'),
          content: (
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => {
                const on = log.activePreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    className={`btn justify-start text-left ${on ? 'border-accent bg-accent/10 text-accent' : ''}`}
                    onClick={() => {
                      load(p.scenario, p.actions, p.id);
                    }}
                  >
                    {tl(p.label)}
                  </button>
                );
              })}
            </div>
          ),
        },
        {
          id: 'verify',
          label: t('panel.verify'),
          content: result && (
            <div className="flex flex-col gap-2">
              <p className="m-0 text-sm">{t('verify.intro', { states: result.states })}</p>
              <div className="rounded-lg border border-border p-2 text-sm">
                <p className="m-0 flex items-center gap-2 font-semibold">
                  {t('verify.exclusion')}
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs ${result.violation ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'}`}
                  >
                    {result.violation ? t('verify.broken') : t('verify.holds')}
                  </span>
                </p>
                {result.violationPath && (
                  <button
                    type="button"
                    className="btn mt-2 px-2 py-0.5 text-xs"
                    onClick={() => {
                      load(
                        scenario,
                        result.violationPath!.map((thread) => ({ thread })),
                        null,
                        true,
                      );
                    }}
                  >
                    {t('verify.show')}
                  </button>
                )}
              </div>
              <div className="rounded-lg border border-border p-2 text-sm">
                <p className="m-0 font-semibold">
                  {t('verify.overtakes', { n: result.maxCounters.overtakes ?? 0 })}
                </p>
                <p className="m-0 mt-1 text-xs text-muted">{t('verify.overtakesHint')}</p>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}
