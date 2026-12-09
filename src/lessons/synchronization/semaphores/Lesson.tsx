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
import { laneCell } from '@/components/laneTable';
import { codeFor } from './code';
import {
  explore,
  IMPLS,
  LIMITS,
  SCENARIOS,
  simulate,
  type Action,
  type Impl,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';
import { LANE } from './lane';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function SemaphoresLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [scenario, setScenario] = usePresetSetting<ScenarioId>(
    'scenario',
    SCENARIOS,
    initial.scenario,
  );
  const [impl, setImpl] = usePresetSetting<Impl>('impl', IMPLS, initial.impl);
  const [panel, setPanel] = useState('code');

  const sim = useCallback(
    (list: readonly Action[]) => simulate(list, scenario, impl),
    [scenario, impl],
  );
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.scenario === scenario && p.impl === impl),
    manualKeys: ['scenario', 'impl'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const result = useMemo(
    () => (panel === 'verify' ? explore(scenario, impl) : null),
    [panel, scenario, impl],
  );

  const load = (
    sc: ScenarioId,
    im: Impl,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setScenario(sc, presetId !== null);
    setImpl(im, presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (thread: number) => log.dispatch({ thread });

  const ruleKey = `verify.rule.${scenario}` as StringKey;

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <ScenarioTabs
              ignoreActive
              label={t('scenario.label')}
              value={scenario}
              onChange={(s) => {
                load(s as ScenarioId, impl, []);
              }}
              scenarios={SCENARIOS.map((s) => ({ id: s, label: t(`scenario.${s}` as StringKey) }))}
            />
            <ScenarioTabs
              ignoreActive
              label={t('impl.label')}
              value={impl}
              onChange={(i) => {
                load(scenario, i as Impl, []);
              }}
              scenarios={IMPLS.map((i) => ({ id: i, label: t(`impl.${i}` as StringKey) }))}
            />
          </div>
          <Stage state={step.state} t={t} onStep={dispatch} full={full} />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={player.index === 0} onClick={log.undo}>
              {t('act.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={actions.length === 0}
              onClick={() => {
                load(scenario, impl, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
          <ThreadSwimlane
            lanes={step.state.threads.map((_, idx) => ({
              id: String(idx),
              label: `T${idx + 1}`,
              colorIdx: idx,
            }))}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const k = tr?.narration.key;
              const cell = laneCell(LANE, k, tg);
              return {
                laneId: String(a.thread),
                label: cell.label,
                tone: cell.tone,
                title: tr ? t(tr.narration.key, tr.narration.params) : undefined,
              };
            })}
            activeStep={player.index}
            onSeek={player.seek}
          />
        </div>
      }
      controls={<Player player={player} />}
      notice={<ActionLogNotice log={log} limit={LIMITS.maxActions} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: (
            <CodePanel code={codeFor(scenario, impl)} active={step.marks} title="semaphore.c" />
          ),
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
                      load(p.scenario, p.impl, p.actions, p.id);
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
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm">{t('verify.intro', { states: result.states })}</p>
              <div className="rounded-lg border border-border p-2 text-sm">
                <p className="m-0 text-xs text-muted">{t('verify.rule')}</p>
                <p className="m-0 font-semibold">{t(ruleKey)}</p>
                {scenario !== 'deadlock' && (
                  <p
                    className={`m-0 mt-1 text-xs font-semibold ${result.violation ? 'text-err' : 'text-ok'}`}
                  >
                    {result.violation ? t('verify.broken') : t('verify.holds')}
                  </p>
                )}
              </div>
              <div className="rounded-lg border border-border p-2 text-sm">
                <p className="m-0 flex items-center gap-2 font-semibold">
                  {t('verify.deadlockRow')}
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs ${result.deadlock ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'}`}
                  >
                    {result.deadlock ? t('verify.yes') : t('verify.no')}
                  </span>
                </p>
                {result.deadlockPath && (
                  <button
                    type="button"
                    className="btn mt-2 px-2 py-0.5 text-xs"
                    onClick={() => {
                      load(
                        scenario,
                        impl,
                        result.deadlockPath!.map((thread) => ({ thread })),
                        null,
                        true,
                      );
                    }}
                  >
                    {t('verify.show')}
                  </button>
                )}
              </div>
              {(scenario === 'mutex' || scenario === 'pool') && (
                <p className="m-0 text-xs text-muted">{t('verify.max', { n: result.maxInCs })}</p>
              )}
            </div>
          ),
        },
      ]}
    />
  );
}
