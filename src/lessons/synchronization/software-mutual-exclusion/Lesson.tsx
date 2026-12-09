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
  ALGOS,
  LIMITS,
  simulate,
  verify,
  type Action,
  type Algo,
  type Counterexample,
  type ProcId,
} from './engine';
import { PRESETS } from './presets';
import { Stage } from './Stage';
import { strings, type StringKey } from './strings';
import { LANE } from './lane';

const PRESET_IDS = PRESETS.map((p) => p.id);

export default function SoftwareMutualExclusionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [algo, setAlgo] = usePresetSetting<Algo>('algo', ALGOS, initial.algo);
  const [panel, setPanel] = useState('code');

  const sim = useCallback((list: readonly Action[]) => simulate(list, algo), [algo]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.algo === algo),
    manualKeys: ['algo'],
  });
  const { actions, player, step } = log;
  // Compared with the player position: after scrubbing back, a new action replaces the future.
  const full = !log.canDispatch;
  // The exhaustive search is cheap, but only run it while the Verifier tab is open.
  const verdict = useMemo(() => (panel === 'verify' ? verify(algo) : null), [panel, algo]);

  const load = (
    a: Algo,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setAlgo(a, presetId !== null);
    log.load(list, presetId, { replay });
  };
  const dispatch = (proc: ProcId) => log.dispatch({ proc });
  const showCounterexample = (c: Counterexample) => {
    load(
      algo,
      c.actions.map((proc) => ({ proc })),
      null,
      true,
    );
  };

  const rows: {
    id: 'mutualExclusion' | 'deadlock' | 'progress';
    key: StringKey;
    help: StringKey;
  }[] = [
    { id: 'mutualExclusion', key: 'verify.me', help: 'verify.meHelp' },
    { id: 'deadlock', key: 'verify.deadlock', help: 'verify.deadlockHelp' },
    { id: 'progress', key: 'verify.progress', help: 'verify.progressHelp' },
  ];

  return (
    <Workbench
      onPanelChange={setPanel}
      stage={
        <div className="flex flex-col gap-3">
          <ScenarioTabs
            ignoreActive
            label={t('algo.label')}
            value={algo}
            onChange={(a) => {
              load(a as Algo, []);
            }}
            scenarios={ALGOS.map((a) => ({ id: a, label: t(`algo.${a}` as StringKey) }))}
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
                load(algo, []);
              }}
            >
              {t('act.clear')}
            </button>
          </div>
          <ThreadSwimlane
            lanes={[
              { id: '0', label: 'P0', colorIdx: 0 },
              { id: '1', label: 'P1', colorIdx: 1 },
            ]}
            events={actions.map((a, i) => {
              const tr = log.trace[i + 1];
              const k = tr?.narration.key;
              const cell = laneCell(LANE, k, tg);
              return {
                laneId: String(a.proc),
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
          content: <CodePanel code={codeFor(algo)} active={step.marks} title="mutex.c" />,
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
                      load(p.algo, p.actions, p.id);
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
          content: verdict && (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm">{t('verify.intro', { states: verdict.states })}</p>
              {verdict.ticketBound !== null && (
                <p className="m-0 text-xs text-muted">
                  {t('verify.ticketBound', { n: verdict.ticketBound })}
                </p>
              )}
              {verdict.truncated && (
                <p className="m-0 text-xs text-warn">{t('verify.truncated')}</p>
              )}
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {rows.map((r) => {
                  const bad = verdict[r.id];
                  return (
                    <li key={r.id} className="rounded-lg border border-border p-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold">{t(r.key)}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                            bad ? 'bg-err/15 text-err' : 'bg-ok/15 text-ok'
                          }`}
                        >
                          {bad ? t('verify.fail') : t('verify.ok')}
                        </span>
                      </div>
                      <p className="m-0 mt-1 text-xs text-muted">{t(r.help)}</p>
                      {bad && (
                        <button
                          type="button"
                          className="btn mt-2 px-2 py-0.5 text-xs"
                          onClick={() => showCounterexample(bad)}
                        >
                          {t('verify.show')}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
              <p className="m-0 text-xs text-muted">{t('verify.bounded')}</p>
            </div>
          ),
        },
      ]}
    />
  );
}
