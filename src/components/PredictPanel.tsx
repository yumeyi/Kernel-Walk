import { useI18n } from '@/i18n/I18nProvider';
import type { Predict } from './usePredict';

/**
 * The "predict, then see" switch, the pending question and the verdict. Pass it to `Workbench`'s
 * `notice` slot so it sits right above the player controls.
 */
export function PredictPanel({
  predict,
  enabled,
  onToggle,
}: {
  predict: Predict;
  enabled: boolean;
  onToggle: (on: boolean) => void;
}) {
  const { t } = useI18n();
  const { question, feedback, score } = predict;
  return (
    <div className={`${question || feedback ? 'mb-2.5' : 'mb-1.5'} flex flex-col gap-1.5 text-sm`}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            className="accent-[rgb(var(--accent))]"
            checked={enabled}
            onChange={(e) => onToggle(e.target.checked)}
          />
          {t('predict.toggle')}
        </label>
        {enabled && score.total > 0 && (
          <span className="text-xs text-muted">
            {t('predict.score', { right: score.right, total: score.total })}
          </span>
        )}
      </div>
      <div role="status" aria-live="polite">
        {feedback && (
          <p
            className={`m-0 mb-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${feedback.right ? 'border-ok/50 text-ok' : 'border-err/50 text-err'}`}
          >
            {feedback.right ? t('predict.right') : t('predict.wrong', { a: feedback.answer })}
          </p>
        )}
        {question && (
          <div className="rounded-lg border border-accent/60 bg-accent/5 px-2.5 py-1.5">
            <p className="m-0 mb-1.5 text-xs font-medium">{question.prompt}</p>
            <div className="flex flex-wrap gap-1.5">
              {question.options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  className="btn px-2.5 py-1 text-xs"
                  onClick={() => predict.answer(o.id)}
                >
                  {o.label}
                </button>
              ))}
              <button
                type="button"
                className="btn ml-auto px-2.5 py-1 text-xs text-muted"
                onClick={predict.skip}
              >
                {t('predict.skip')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
