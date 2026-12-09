import { useCallback, useId, useMemo, useState } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { NumberInput } from '@/components/NumberInput';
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
  clampCapacity,
  explore,
  LIMITS,
  SCENARIOS,
  simulate,
  type Action,
  type ScenarioId,
  type Who,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';
import { LANE } from './lane';

const PRESET_IDS = PRESETS.map((p) => p.id);
const CAPACITIES = Array.from({ length: LIMITS.maxCapacity - LIMITS.minCapacity + 1 }, (_, i) =>
  String(LIMITS.minCapacity + i),
);

export default function BoundedBufferLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [scenario, setScenario] = usePresetSetting<ScenarioId>(
    'scenario',
    SCENARIOS,
    initial.scenario,
  );
  const [capacitySetting, setCapacitySetting] = usePresetSetting(
    'cap',
    CAPACITIES,
    String(initial.capacity),
  );
  const capacity = clampCapacity(Number(capacitySetting));
  const capId = useId();
  const [panel, setPanel] = useState('code');

  const sim = useCallback(
    (list: readonly Action[]) => simulate(list, scenario, capacity),
    [scenario, capacity],
  );
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) =>
      PRESETS.some((p) => p.id === id && p.scenario === scenario && p.capacity === capacity),
    manualKeys: ['scenario', 'cap'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const result = useMemo(
    () => (panel === 'verify' ? explore(scenario, capacity) : null),
    [panel, scenario, capacity],
  );

  const load = (
    sc: ScenarioId,
    cap: number,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setScenario(sc, presetId !== null);
    setCapacitySetting(String(clampCapacity(cap)), presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (who: Who) => log.dispatch({ who });
  const show = (path: readonly Who[] | null) => {
    if (!path) return;
    load(
      scenario,
      capacity,
      path.map((who) => ({ who })),
      null,
      true,
    );
  };

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <ScenarioTabs
              ignoreActive
              label={t('scenario.label')}
              value={scenario}
              onChange={(s) => {
                load(s as ScenarioId, capacity, []);
              }}
              scenarios={SCENARIOS.map((s) => ({ id: s, label: t(`scenario.${s}` as StringKey) }))}
            />
            <div className="flex flex-col gap-1">
              <label className="text-xs text-muted" htmlFor={capId}>
                {t('cap.label')}
              </label>
              <NumberInput
                id={capId}
                className="input w-20 font-mono"
                value={capacity}
                min={LIMITS.minCapacity}
                max={LIMITS.maxCapacity}
                onChange={(v) => {
                  load(scenario, v, []);
                }}
              />
            </div>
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
                load(scenario, capacity, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
          <ThreadSwimlane
            lanes={[
              { id: '0', label: t('thread.producer'), colorIdx: 0 },
              { id: '1', label: t('thread.consumer'), colorIdx: 1 },
            ]}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const k = tr?.narration.key;
              const cell = laneCell(LANE, k, tg);
              return {
                laneId: String(a.who),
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
          content: <CodePanel code={codeFor(scenario)} active={step.marks} title="buffer.c" />,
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
                      load(p.scenario, p.capacity, p.actions, p.id);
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
              <p className="m-0 text-sm">
                {t('verify.intro', { n: capacity, states: result.states })}
              </p>
              {result.truncated && <p className="m-0 text-xs text-warn">{t('verify.truncated')}</p>}
              {(
                [
                  ['verify.deadlock', result.deadlock, result.deadlockPath, true],
                  ['verify.overflow', result.overflow, result.overflowPath, true],
                  ['verify.underflow', result.underflow, null, true],
                  ['verify.completes', result.completes, null, false],
                ] as const
              ).map(([key, value, path, bad]) => (
                <div key={key} className="rounded-lg border border-border p-2 text-sm">
                  <p className="m-0 flex items-center gap-2 font-semibold">
                    {t(key)}
                    <span
                      className={`rounded px-1.5 py-0.5 text-xs ${
                        value === bad ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'
                      }`}
                    >
                      {value ? t('verify.yes') : t('verify.no')}
                    </span>
                  </p>
                  {path && (
                    <button
                      type="button"
                      className="btn mt-2 px-2 py-0.5 text-xs"
                      onClick={() => show(path)}
                    >
                      {t('verify.show')}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ),
        },
      ]}
    />
  );
}
