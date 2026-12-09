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
import { code } from './code';
import { explore, LIMITS, MODES, simulate, type Action, type Mode } from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';
import { LANE } from './lane';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function LockFreeLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [mode, setMode] = usePresetSetting<Mode>('mode', MODES, initial.mode);
  const [panel, setPanel] = useState('code');

  const sim = useCallback((list: readonly Action[]) => simulate(list, mode), [mode]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.mode === mode),
    manualKeys: ['mode'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const result = useMemo(() => (panel === 'verify' ? explore(mode) : null), [panel, mode]);

  const load = (
    m: Mode,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setMode(m, presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (thread: 0 | 1) => log.dispatch({ thread });

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            ignoreActive
            label={t('mode.label')}
            value={mode}
            onChange={(m) => {
              load(m as Mode, []);
            }}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}` as StringKey) }))}
          />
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
                load(mode, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
          <ThreadSwimlane
            lanes={[
              { id: '0', label: 'T1', colorIdx: 0 },
              { id: '1', label: 'T2', colorIdx: 1 },
            ]}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const k = tr?.narration.key;
              const cell = laneCell(LANE, k, tg);
              const newlyCorrupt = Boolean(tr?.state.corrupt && !log.trace[i]?.state.corrupt);
              return {
                laneId: String(a.thread),
                label: newlyCorrupt ? 'ABA' : cell.label,
                tone: newlyCorrupt ? 'err' : cell.tone,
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
          content: <CodePanel code={code} active={step.marks} title="stack.c" />,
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
                      load(p.mode, p.actions, p.id);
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
                <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">
                  {t('verify.corruption')}
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs ${result.corruption ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'}`}
                  >
                    {result.corruption ? t('verify.yes') : t('verify.no')}
                  </span>
                </p>
                {result.corruptionPath && (
                  <button
                    type="button"
                    className="btn mt-2 px-2 py-0.5 text-xs"
                    onClick={() => {
                      load(mode, result.corruptionPath!, null, true);
                    }}
                  >
                    {t('verify.show')}
                  </button>
                )}
              </div>
              <div className="rounded-lg border border-border p-2 text-sm">
                <p className="m-0 flex items-center gap-2 font-semibold">
                  {t('verify.completes')}
                  <span
                    className={`rounded px-1.5 py-0.5 text-xs ${result.completes ? 'bg-ok/15 text-ok' : 'bg-err/15 text-err'}`}
                  >
                    {result.completes ? t('verify.yes') : t('verify.no')}
                  </span>
                </p>
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}
