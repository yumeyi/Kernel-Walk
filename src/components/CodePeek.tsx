import { useI18n } from '@/i18n/I18nProvider';
import type { CodePeekData } from './codePeekContext';
import { tokenizeLines } from './highlightC';

const TONE: Record<string, string> = {
  keyword: 'text-[rgb(var(--syn-kw))] font-semibold',
  type: 'text-[rgb(var(--syn-type))]',
  number: 'text-[rgb(var(--syn-lit))]',
  string: 'text-[rgb(var(--syn-lit))]',
  preproc: 'text-[rgb(var(--syn-pre))] font-semibold',
  comment: 'text-muted italic',
  fn: 'text-accent',
  plain: '',
};

const MAX_LINES = 4;

/**
 * Phones only: the lines the current step highlights, shown right under the narration so the
 * code stays in sight while stepping (the full listing is in a side panel far below).
 */
export function CodePeek({ data, onShowAll }: { data: CodePeekData; onShowAll: () => void }) {
  const { t } = useI18n();
  const shown = data.lines.slice(0, MAX_LINES);
  // Drop the indentation the shown lines share so they fit a narrow screen.
  const indent = Math.min(
    ...shown.map(([, text]) => (text.trim() ? text.length - text.trimStart().length : Infinity)),
  );
  const cut = Number.isFinite(indent) ? indent : 0;
  return (
    <div className="rounded-lg border border-border px-2 py-1.5 lg:hidden">
      <div className="mb-1 flex items-center justify-between gap-2 text-xs text-muted">
        <span>
          <span>{t('peek.title')}</span>
          {data.title && <span className="ml-1">· {data.title}</span>}
        </span>
        <button
          type="button"
          className="shrink-0 text-accent underline-offset-2 hover:underline"
          onClick={onShowAll}
        >
          {t('peek.all')}
        </button>
      </div>
      <pre
        // Long lines scroll sideways, so the region must be keyboard-reachable.
        role="region"
        aria-label={t('peek.title')}
        tabIndex={0}
        className="m-0 overflow-x-auto font-mono text-[12px] leading-5"
      >
        <code>
          {shown.map(([n, text]) => (
            <div key={n} className="flex">
              <span className="w-8 shrink-0 select-none pr-2 text-right tabular-nums text-accent">
                {n}
              </span>
              <span className="whitespace-pre">
                {(tokenizeLines(text.slice(cut), data.lang)[0] ?? []).map((tk, j) => (
                  <span key={j} className={TONE[tk.kind]}>
                    {tk.text}
                  </span>
                ))}
              </span>
            </div>
          ))}
          {data.lines.length > MAX_LINES && <div className="pl-8 text-muted">…</div>}
        </code>
      </pre>
    </div>
  );
}
