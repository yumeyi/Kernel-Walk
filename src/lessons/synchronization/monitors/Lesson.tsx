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
import { InlineCode } from '@/components/InlineCode';
import { Workbench } from '@/components/Workbench';
import { codeFor } from './code';
import {
  explore,
  LIMITS,
  SCENARIOS,
  simulate,
  threadStatus,
  type Action,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function MonitorsLesson() {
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
            lanes={[
              { id: '0', label: 'P', colorIdx: 0 },
              { id: '1', label: 'C1', colorIdx: 1 },
              { id: '2', label: 'C2', colorIdx: 2 },
            ]}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const st = tr?.state;
              const newlyViolated = Boolean(st?.violated && !log.trace[i]?.state.violated);
              const th = st?.threads[a.thread];
              const owns = st?.owners.m === a.thread;
              // Hoare signal: the signaler waits in the urgent queue to get the monitor back
              const wait =
                th?.status === 'cvSleep' || th?.status === 'mutexWait' || th?.status === 'urgent';
              // done only when the thread has no operation left (P runs two rounds)
              const done = st ? threadStatus(scenario, st, a.thread) === 'done' : false;
              return {
                laneId: String(a.thread),
                label: newlyViolated
                  ? 'ERR'
                  : th?.status === 'cvSleep'
                    ? 'cv'
                    : th?.status === 'mutexWait'
                      ? 'wait'
                      : th?.status === 'urgent'
                        ? 'urg'
                        : done
                          ? 'done'
                          : owns
                            ? 'mon'
                            : 'step',
                tone: newlyViolated ? 'err' : wait ? 'warn' : owns ? 'ok' : 'normal',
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
          content: <CodePanel code={codeFor(scenario)} active={step.marks} title="monitor.c" />,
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
                    <InlineCode text={tl(p.label)} />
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
                <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
                  {t('verify.invariant')}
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
              {(
                [
                  ['verify.deadlock', result.deadlock, true],
                  ['verify.completes', result.completes, false],
                ] as const
              ).map(([key, value, badWhenTrue]) => (
                <div key={key} className="rounded-lg border border-border p-2 text-sm">
                  <p className="m-0 flex items-center gap-2 font-semibold">
                    {t(key)}
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs ${value === badWhenTrue ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'}`}
                    >
                      {value ? t('verify.yes') : t('verify.no')}
                    </span>
                  </p>
                </div>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
