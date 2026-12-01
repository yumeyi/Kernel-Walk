import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import type { QuizQuestion, QuizTryIt } from '@/lessons/types';
import { InlineCode } from './InlineCode';
import { normalizeNumberText } from './numberText';
import { optionOrder } from './quizOrder';

export function Quiz({
  questions,
  onAllCorrect,
  onTry,
}: {
  questions: QuizQuestion[];
  /** Fired once all questions in the quiz have been answered correctly. */
  onAllCorrect?: () => void;
  /** Load a question's `tryIt` data into the lesson's simulator. */
  onTry?: (params: QuizTryIt) => void;
}) {
  const { t } = useI18n();
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<Record<number, Verdict>>({});
  const allRight = questions.length > 0 && questions.every((_, i) => results[i] === 'right');
  // Report completion from an effect, not inside a state updater (which may run twice).
  const onAllCorrectRef = useRef(onAllCorrect);
  onAllCorrectRef.current = onAllCorrect;
  useEffect(() => {
    if (allRight) onAllCorrectRef.current?.();
  }, [allRight]);

  if (questions.length === 0) return null;

  const checkedCount = Object.values(results).filter((v) => v !== 'idle').length;
  const rightCount = Object.values(results).filter((v) => v === 'right').length;

  const onVerdict = (index: number, verdict: Verdict) => {
    setResults((prev) => ({ ...prev, [index]: verdict }));
  };

  const resetAll = () => {
    setAttempt((a) => a + 1);
    setResults({});
  };

  return (
    <div className="flex flex-col gap-4">
      {checkedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2 text-sm">
          <span
            role="status"
            className={rightCount === questions.length ? 'font-semibold text-ok' : 'text-text'}
          >
            {t('quiz.score', { right: rightCount, total: questions.length })}
          </span>
          <button type="button" className="btn py-1 text-xs" onClick={resetAll}>
            {t('quiz.reset')}
          </button>
        </div>
      )}
      <ol className="m-0 grid list-none gap-4 p-0">
        {questions.map((q, i) => (
          <li key={`${attempt}-${i}`}>
            <QuestionCard q={q} n={i + 1} onVerdict={(v) => onVerdict(i, v)} onTry={onTry} />
          </li>
        ))}
      </ol>
    </div>
  );
}

type Verdict = 'idle' | 'right' | 'wrong';

function QuestionCard({
  q,
  n,
  onVerdict,
  onTry,
}: {
  q: QuizQuestion;
  n: number;
  onVerdict: (v: Verdict) => void;
  onTry?: (params: QuizTryIt) => void;
}) {
  const { t, tl } = useI18n();
  const groupName = useId();
  const promptId = useId();
  const [choice, setChoice] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [verdict, setVerdict] = useState<Verdict>('idle');
  const [revealed, setRevealed] = useState(false);

  const updateVerdict = (v: Verdict) => {
    setVerdict(v);
    // A right answer after "Show answer" is not counted towards the score or the passed quiz.
    onVerdict(v === 'right' && revealed ? 'wrong' : v);
  };

  const check = () => {
    if (q.kind === 'choice') {
      updateVerdict(choice === q.answer ? 'right' : 'wrong');
    } else {
      // Allow grouping commas and spaces in numeric answers (e.g. "1,000"), and the full-width
      // digits and minus signs that lesson text and CJK keyboards produce.
      const cleaned = normalizeNumberText(text).replace(/[,\s]/g, '');
      const v = Number(cleaned);
      updateVerdict(
        cleaned !== '' && Number.isFinite(v) && Math.abs(v - q.answer) <= (q.tolerance ?? 1e-9)
          ? 'right'
          : 'wrong',
      );
    }
  };
  const answerText =
    q.kind === 'choice'
      ? tl(q.options[q.answer] ?? { en: '', 'zh-TW': '' })
      : q.unit
        ? `${q.answer} ${typeof q.unit === 'string' ? q.unit : tl(q.unit)}`
        : String(q.answer);
  const done = verdict === 'right' || revealed;
  const order = useMemo(
    () => (q.kind === 'choice' ? optionOrder(q.prompt.en, q.options.length) : []),
    [q],
  );

  return (
    <fieldset className="card m-0 p-4">
      <legend className="sr-only">{`Q${n}`}</legend>
      <p id={promptId} className="m-0 mb-3 font-medium">
        <span className="mr-2 font-mono text-muted">Q{n}.</span>
        <InlineCode text={tl(q.prompt)} />
      </p>
      {q.kind === 'choice' ? (
        <div className="grid gap-1.5">
          {order.map((i) => (
            <label
              key={i}
              className={`flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm ${
                done && i === q.answer
                  ? 'border-ok bg-ok/10'
                  : choice === i
                    ? 'border-accent bg-accent/5'
                    : 'border-border'
              }`}
            >
              <input
                type="radio"
                name={groupName}
                className="mt-1"
                checked={choice === i}
                onChange={() => {
                  setChoice(i);
                  updateVerdict('idle');
                }}
              />
              <span>
                <InlineCode text={tl(q.options[i]!)} />
              </span>
            </label>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <input
            className="input max-w-[12rem] font-mono"
            // iOS's decimal keypad has no minus key, so negative answers need the full keyboard
            inputMode={q.answer < 0 ? 'text' : 'decimal'}
            placeholder={t('quiz.numberPlaceholder')}
            aria-labelledby={promptId}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              updateVerdict('idle');
            }}
            // Match the disabled Check button: Enter on an empty field is not a wrong answer.
            onKeyDown={(e) => e.key === 'Enter' && text.trim() !== '' && check()}
          />
          {q.unit && (
            <span className="text-sm text-muted">
              {typeof q.unit === 'string' ? q.unit : tl(q.unit)}
            </span>
          )}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn btn-primary"
          onClick={check}
          disabled={q.kind === 'choice' ? choice === null : text.trim() === ''}
        >
          {t('quiz.check')}
        </button>
        {verdict === 'wrong' && !revealed && (
          <button type="button" className="btn" onClick={() => setRevealed(true)}>
            {t('quiz.showAnswer')}
          </button>
        )}
        {q.tryIt && onTry && (
          <button type="button" className="btn" onClick={() => onTry(q.tryIt!)}>
            {t('quiz.tryIt')}
          </button>
        )}
        <span
          role="status"
          className={`text-sm font-medium ${verdict === 'right' ? 'text-ok' : verdict === 'wrong' ? 'text-err' : ''}`}
        >
          {verdict === 'right'
            ? t(revealed ? 'quiz.correctRevealed' : 'quiz.correct')
            : verdict === 'wrong'
              ? t('quiz.incorrect')
              : ''}
        </span>
      </div>
      {done && (
        <div className="mt-3 rounded-md bg-surface-2 px-3 py-2 text-sm leading-6">
          {revealed && verdict !== 'right' && (
            <p className="m-0 mb-1 font-medium">
              <InlineCode text={t('quiz.answer', { a: answerText })} />
            </p>
          )}
          <p className="m-0">
            <InlineCode text={tl(q.explanation)} />
          </p>
        </div>
      )}
    </fieldset>
  );
}
