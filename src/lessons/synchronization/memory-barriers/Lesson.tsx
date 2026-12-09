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
  bufferOnlyOutcomes,
  explore,
  LIMITS,
  MODELS,
  SCENARIOS,
  simulate,
  type Action,
  type Model,
  type ScenarioId,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';
import { LANE } from './lane';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function MemoryBarriersLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [scenario, setScenario] = usePresetSetting<ScenarioId>(
    'scenario',
    SCENARIOS,
    initial.scenario,
  );
  const [model, setModel] = usePresetSetting<Model>('model', MODELS, initial.model);
  const [fenceSetting, setFenceSetting] = usePresetSetting<'on' | 'off'>(
    'fence',
    ['on', 'off'],
    initial.fence ? 'on' : 'off',
  );
  const fence = fenceSetting === 'on';
  const [panel, setPanel] = useState('code');

  const sim = useCallback(
    (list: readonly Action[]) => simulate(list, scenario, model, fence),
    [scenario, model, fence],
  );
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) =>
      PRESETS.some(
        (p) => p.id === id && p.scenario === scenario && p.model === model && p.fence === fence,
      ),
    manualKeys: ['scenario', 'model', 'fence'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const result = useMemo(
    () => (panel === 'verify' ? explore(scenario, model, fence) : null),
    [panel, scenario, model, fence],
  );
  // Results that only the store buffers make possible (none under SC by definition).
  const bufferOnly = useMemo(
    () =>
      panel === 'verify' && model === 'tso' && scenario !== 'peterson'
        ? bufferOnlyOutcomes(scenario, fence)
        : null,
    [panel, scenario, model, fence],
  );

  const load = (
    sc: ScenarioId,
    m: Model,
    f: boolean,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setScenario(sc, presetId !== null);
    setModel(m, presetId !== null);
    setFenceSetting(f ? 'on' : 'off', presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (a: Action) => log.dispatch(a);

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <ScenarioTabs
              ignoreActive
              label={t('scenario.label')}
              value={scenario}
              onChange={(s) => {
                load(s as ScenarioId, model, fence, []);
              }}
              scenarios={SCENARIOS.map((s) => ({ id: s, label: t(`scenario.${s}` as StringKey) }))}
            />
            <ScenarioTabs
              ignoreActive
              label={t('model.label')}
              value={model}
              onChange={(m) => {
                load(scenario, m as Model, fence, []);
              }}
              scenarios={MODELS.map((m) => ({ id: m, label: t(`model.${m}` as StringKey) }))}
            />
            <ScenarioTabs
              ignoreActive
              label={t('fence.label')}
              value={fence ? 'on' : 'off'}
              onChange={(f) => {
                load(scenario, model, f === 'on', []);
              }}
              scenarios={[
                { id: 'off', label: t('fence.off') },
                { id: 'on', label: t('fence.on') },
              ]}
            />
          </div>
          <Stage state={step.state} t={t} onAction={dispatch} full={full} />
          <ThreadSwimlane
            lanes={[
              { id: '0', label: 'T1', colorIdx: 0 },
              { id: '1', label: 'T2', colorIdx: 1 },
            ]}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const k = tr?.narration.key;
              const cell = laneCell(LANE, k, tg);
              return {
                laneId: String(a.thread),
                label: a.kind === 'drain' ? tg('swimlane.cell.drain') : cell.label,
                tone: a.kind === 'drain' ? 'ok' : cell.tone,
                title: tr ? t(tr.narration.key, tr.narration.params) : undefined,
              };
            })}
            activeStep={player.index}
            onSeek={player.seek}
          />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" disabled={player.index === 0} onClick={log.undo}>
              {t('act.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={actions.length === 0}
              onClick={() => {
                load(scenario, model, fence, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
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
            <CodePanel code={codeFor(scenario, fence)} active={step.marks} title="litmus.c" />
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
                      load(p.scenario, p.model, p.fence, p.actions, p.id);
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
                {t(model === 'sc' ? 'verify.introSc' : 'verify.intro', { states: result.states })}
              </p>
              {scenario === 'peterson' ? (
                <div className="rounded-lg border border-border p-2 text-sm">
                  <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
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
                        load(scenario, model, fence, result.violationPath!, null, true);
                      }}
                    >
                      {t('verify.show')}
                    </button>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-border p-2 text-sm">
                  <p className="m-0 mb-1 font-semibold">{t('verify.outcomes')}</p>
                  <ul className="m-0 flex list-none flex-col gap-1 p-0 font-mono text-xs">
                    {result.outcomes.map((o) => (
                      <li key={o.label} className="flex justify-between gap-3">
                        <span>{o.label}</span>
                        {bufferOnly?.has(o.label) && (
                          <span className="rounded bg-warn/15 px-1.5 font-sans text-warn">
                            {t('verify.bufferOnly')}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {scenario === 'sb' && (
                <p className="m-0 text-xs text-muted">
                  {t(fence ? 'verify.sbHintFence' : 'verify.sbHint')}
                </p>
              )}
              {scenario === 'mp' && <p className="m-0 text-xs text-muted">{t('verify.mpHint')}</p>}
            </div>
          ),
        },
      ]}
    />
  );
}
