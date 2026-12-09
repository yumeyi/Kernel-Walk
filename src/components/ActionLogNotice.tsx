import { useI18n } from '@/i18n/I18nProvider';
import type { ActionLog } from './useActionLog';

/**
 * Says so when an action taken at an earlier step (or an undo in the middle) dropped the later
 * steps, and offers to bring them back. With `limit`, it also says why the action buttons are
 * disabled once the log is full, and, after an example or counterexample was loaded with
 * `load(…, { replay: true })`, how many actions it has, with a button to jump to the end.
 * Pass it to `Workbench`'s `notice` slot.
 */
export function ActionLogNotice({ log, limit }: { log: ActionLog; limit?: number }) {
  const { t } = useI18n();
  return (
    <div role="status" aria-live="polite">
      {limit !== undefined && !log.canDispatch && log.discarded === 0 && (
        <p className="m-0 mb-3 text-sm text-muted">{t('actionLog.limit', { n: limit })}</p>
      )}
      {log.replay && log.discarded === 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-sm">
          <span>{t('actionLog.replay', { n: log.replay.steps })}</span>
          <button
            type="button"
            className="btn ml-auto px-2 py-0.5 text-xs"
            onClick={log.replay.toEnd}
          >
            {t('actionLog.toEnd')}
          </button>
        </div>
      )}
      {log.discarded > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 px-3 py-1.5 text-sm">
          <span>
            {t(log.discardCause === 'undo' ? 'actionLog.undone' : 'actionLog.discarded', {
              n: log.discarded,
            })}
          </span>
          <button type="button" className="btn ml-auto px-2 py-0.5 text-xs" onClick={log.restore}>
            {t('actionLog.restore')}
          </button>
        </div>
      )}
    </div>
  );
}
