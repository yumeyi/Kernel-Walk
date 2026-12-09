import { useCallback, useMemo } from 'react';
import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { PresetStrip } from '@/components/PresetStrip';
import { ScenarioTabs } from '@/components/ScenarioTabs';
import { ThreadSwimlane } from '@/components/ThreadSwimlane';
import { useActionLog } from '@/components/useActionLog';
import { useLessonParam } from '@/components/useLessonParam';
import { usePresetSetting } from '@/components/usePresetSetting';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import {
  enumerateOutcomes,
  EXPECTED,
  LIMITS,
  simulate,
  type Action,
  type Mode,
  type ThreadId,
} from './engine';
import { PRESETS } from './presets';
import { LANE } from './lane';
import { Stage } from './Stage';
import { strings } from './strings';

const PRESET_IDS = PRESETS.map((p) => p.id);
const MODES: readonly Mode[] = ['race', 'mutex'];
// The listing shows both versions; the lock calls do not run in the "no lock" mode.
const LOCK_MARKS = ['t1-lock', 't1-unlock', 't2-lock', 't2-unlock'] as const;

export default function RaceConditionLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  const [urlPreset] = useLessonParam('preset', PRESETS[0]!.id, PRESET_IDS);
  const initial = PRESETS.find((p) => p.id === urlPreset) ?? PRESETS[0]!;
  const [mode, setMode] = usePresetSetting<Mode>('mode', MODES, initial.mode);

  const sim = useCallback((list: readonly Action[]) => simulate(list, mode), [mode]);
  const log = useActionLog(PRESETS, LIMITS.maxActions, sim, {
    fits: (id) => PRESETS.some((p) => p.id === id && p.mode === mode),
    manualKeys: ['mode'],
  });
  const { actions, player, step } = log;
  const full = !log.canDispatch;
  const outcomes = useMemo(() => enumerateOutcomes(mode), [mode]);

  const dispatch = (thread: ThreadId) => log.dispatch({ thread });

  const load = (
    m: Mode,
    list: readonly Action[],
    presetId: string | null = null,
    replay = false,
  ) => {
    setMode(m, presetId !== null);
    log.load(list, presetId, { replay });
  };

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <PresetStrip
            label={tg('panel.presets')}
            items={PRESETS.map((p) => ({ id: p.id, label: tl(p.label) }))}
            active={log.activePreset}
            onSelect={(id) => {
              const p = PRESETS.find((x) => x.id === id);
              if (p) load(p.mode, p.actions, p.id);
            }}
          />
          <ScenarioTabs
            ignoreActive
            label={t('mode.label')}
            value={mode}
            onChange={(m) => {
              load(m as Mode, []);
            }}
            scenarios={MODES.map((m) => ({ id: m, label: t(`mode.${m}`) }))}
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
              const key = tr?.narration.key;
              const blocked = key === 'step.blocked';
              const mark = tr?.marks?.[0] ?? '';
              const cell = key?.startsWith('step.') ? LANE[key as keyof typeof LANE] : null;
              const label = cell ? t(cell) : String(i + 1);
              return {
                laneId: String(a.thread),
                label,
                tone:
                  tr?.state.correct === false
                    ? 'err'
                    : blocked
                      ? 'warn'
                      : mark.endsWith('-unlock') || mark.endsWith('-store')
                        ? 'ok'
                        : 'normal',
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
            <CodePanel
              code={code}
              active={step.marks}
              title="counter.c"
              dimmed={mode === 'race' ? LOCK_MARKS : undefined}
            />
          ),
        },
        {
          id: 'outcomes',
          label: t('panel.outcomes'),
          content: (
            <div className="flex flex-col gap-3">
              <p className="m-0 text-sm">{t('outcomes.intro', { total: outcomes.total })}</p>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {outcomes.outcomes.map((o) => {
                  const ok = o.value === EXPECTED;
                  return (
                    <li key={o.value} className="rounded-lg border border-border p-2">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-mono text-lg font-bold">{o.value}</span>
                        <span className={`text-xs font-semibold ${ok ? 'text-ok' : 'text-err'}`}>
                          {ok ? t('outcomes.ok') : t('outcomes.bad')}
                        </span>
                        <span className="ml-auto text-xs text-muted">
                          {t('outcomes.row', { count: o.count, total: outcomes.total })}
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 rounded bg-surface-2" role="presentation">
                        <div
                          className={`h-full rounded ${ok ? 'bg-ok' : 'bg-err'}`}
                          style={{ width: `${(o.count / outcomes.total) * 100}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="truncate text-[11px] text-muted">
                          {t('outcomes.example', {
                            order: o.example.map((x) => `T${x + 1}`).join(' '),
                          })}
                        </span>
                        <button
                          type="button"
                          className="btn ml-auto shrink-0 px-2 py-0.5 text-xs"
                          onClick={() => {
                            load(
                              mode,
                              o.example.map((thread) => ({ thread })),
                              null,
                              true,
                            );
                          }}
                        >
                          {t('outcomes.try')}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ),
        },
      ]}
    />
  );
}
