import { useI18n, useLessonStrings } from '@/i18n/I18nProvider';
import { ActionLogNotice } from '@/components/ActionLogNotice';
import { CodePanel } from '@/components/CodePanel';
import { Player } from '@/components/Player';
import { useActionLog } from '@/components/useActionLog';
import { Workbench } from '@/components/Workbench';
import { code } from './code';
import { LIMITS, simulate } from './engine';
import { PRESETS } from './presets';
import { strings } from './strings';

/**
 * Interactive (action-log) simulator template.
 * Appending an action extends the trace and jumps the player to the new step without resetting
 * history; loading a preset replaces `resetKey` and resets the player synchronously.
 */
export default function TemplateInteractiveLesson() {
  const { t: tg, tl } = useI18n();
  const t = useLessonStrings(strings);
  // Log, trace, player, undo/clear, ?preset= sync and the "restore dropped steps" notice.
  // If `simulate` depends on lesson state (e.g. a mode), pass `useCallback((a) => simulate(a, mode), [mode])`.
  const log = useActionLog(PRESETS, LIMITS.maxActions, simulate);
  const { player, step } = log;

  return (
    <Workbench
      stage={
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!log.canDispatch}
              onClick={() => log.dispatch({ kind: 'inc' })}
            >
              {t('act.inc')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={!log.canDispatch}
              onClick={() => log.dispatch({ kind: 'dec' })}
            >
              {t('act.dec')}
            </button>
            <button type="button" className="btn" disabled={player.index === 0} onClick={log.undo}>
              {t('act.undo')}
            </button>
            <button
              type="button"
              className="btn"
              disabled={log.actions.length === 0}
              onClick={log.clear}
            >
              {t('act.clear')}
            </button>
          </div>
          <p className="font-mono text-2xl">counter = {step.state.counter}</p>
        </div>
      }
      controls={<Player player={player} />}
      notice={<ActionLogNotice log={log} limit={LIMITS.maxActions} />}
      narration={t(step.narration.key, step.narration.params)}
      panels={[
        {
          id: 'code',
          label: tg('panel.code'),
          content: <CodePanel code={code} active={step.marks} />,
        },
        {
          id: 'inputs',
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
                    onClick={() => log.loadPreset(p.id)}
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
