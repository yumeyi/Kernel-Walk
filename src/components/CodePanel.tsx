import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { useI18n } from '@/i18n/I18nProvider';
import { linesFor, type MarkedCode } from '@/engine/code';
import { layoutLine } from './codeLayout';
import { useCodePeek, usePanelId, type CodePeekData } from './codePeekContext';
import { tokenizeLines, type CodeLang, type Token, type TokenKind } from './highlightC';

const TOKEN_CLASS: Record<TokenKind, string> = {
  keyword: 'text-[rgb(var(--syn-kw))] font-semibold',
  type: 'text-[rgb(var(--syn-type))]',
  number: 'text-[rgb(var(--syn-lit))]',
  string: 'text-[rgb(var(--syn-lit))]',
  preproc: 'text-[rgb(var(--syn-pre))] font-semibold',
  comment: 'text-muted italic',
  fn: 'text-accent',
  plain: '',
};

interface CodePanelProps {
  code: MarkedCode;
  /** Mark names active on the current step. */
  active?: readonly string[];
  title?: string;
  /** Syntax highlighter mode (default: 'c'). */
  lang?: CodeLang;
  /** Mark names whose lines do not apply right now (e.g. lock calls in the "no lock" mode); shown faded. */
  dimmed?: readonly string[];
}

// Dimmed lines drop syntax colors. Plain muted text keeps >= 4.5:1, which opacity would not.
const MUTED = 'text-muted';

function Tokens({ tokens, mono }: { tokens: readonly Token[]; mono?: boolean }) {
  return (
    <>
      {tokens.map((tk, j) => (
        <span key={j} className={mono ? MUTED : TOKEN_CLASS[tk.kind]}>
          {tk.text}
        </span>
      ))}
    </>
  );
}

/** Read-only C/assembly/pseudo-code listing that highlights the lines tied to the current step. */
export function CodePanel({ code, active, title, lang = 'c', dimmed }: CodePanelProps) {
  const { t } = useI18n();
  const lines = useMemo(
    () => tokenizeLines(code.code, lang).map((tokens) => layoutLine(tokens)),
    [code, lang],
  );
  const hot = useMemo(() => new Set(linesFor(code, active)), [code, active]);
  const faded = useMemo(() => new Set(linesFor(code, dimmed)), [code, dimmed]);

  // Tell the Workbench which lines are current, so phones can show them under the stage.
  const peek = useCodePeek();
  const panel = usePanelId();
  const peekKey = useId();
  const source = code.code.split('\n');
  const peekData =
    panel === null || hot.size === 0
      ? null
      : JSON.stringify({
          panel,
          title,
          lang,
          lines: [...hot].sort((a, b) => a - b).map((n) => [n, source[n - 1] ?? '']),
        } satisfies CodePeekData);
  useEffect(() => {
    peek?.report(peekKey, peekData);
  }, [peek, peekKey, peekData]);
  useEffect(() => () => peek?.report(peekKey, null), [peek, peekKey]);
  const firstHot = Math.min(...hot);
  const ref = useRef<HTMLDivElement>(null);

  const scrollToHot = useCallback(
    (instant = false) => {
      if (!Number.isFinite(firstHot) || !ref.current) return;
      const box = ref.current;
      // Skip while hidden (e.g. inactive Workbench tab); ResizeObserver will run once revealed.
      if (box.clientHeight === 0) return;
      const el = box.querySelector<HTMLElement>(`[data-line="${firstHot}"]`);
      if (!el) return;
      const reduced =
        instant ||
        (typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      const top = el.offsetTop - box.clientHeight / 3;
      box.scrollTo({ top: Math.max(0, top), behavior: reduced ? 'auto' : 'smooth' });
    },
    [firstHot],
  );

  useEffect(() => {
    scrollToHot(false);
  }, [code, scrollToHot]);

  // Re-sync scroll position when an inactive hidden tab becomes visible again.
  useEffect(() => {
    const box = ref.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    let wasHidden = box.clientHeight === 0;
    const ro = new ResizeObserver(() => {
      const hidden = box.clientHeight === 0;
      if (wasHidden && !hidden) scrollToHot(true);
      wasHidden = hidden;
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, [scrollToHot]);

  return (
    <figure className="m-0">
      {title && <figcaption className="label mb-1.5">{title}</figcaption>}
      <div
        ref={ref}
        // Scrollable regions must be keyboard-reachable so arrow keys can scroll long listings.
        role="region"
        aria-label={title ?? t('panel.codeListing')}
        tabIndex={0}
        className="relative max-h-[28rem] overflow-auto rounded-lg border border-border bg-surface-2 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent font-mono text-[12.5px] leading-[1.65]"
      >
        <pre className="m-0">
          <code>
            {lines.map((line, i) => {
              const n = i + 1;
              const on = hot.has(n);
              const dim = faded.has(n) && !on;
              return (
                <div
                  key={n}
                  data-line={n}
                  // Light mode: a white row with an accent ring keeps every syntax color >= 4.5:1
                  // (an accent tint strong enough to notice would not).
                  className={`flex pr-3 transition-colors ${
                    on
                      ? 'bg-surface font-medium shadow-[inset_0_0_0_1px_rgb(var(--accent)/0.4)] dark:bg-accent/15 dark:shadow-none'
                      : ''
                  }`}
                  aria-current={on ? 'step' : undefined}
                >
                  <span
                    className={`w-9 shrink-0 select-none border-l-4 pr-2 text-right tabular-nums ${on ? 'border-accent font-semibold text-accent' : 'border-transparent text-muted'}`}
                  >
                    {n}
                  </span>
                  {line.kind === 'code' ? (
                    <span className="whitespace-pre">
                      {line.tokens.length === 0 ? ' ' : <Tokens tokens={line.tokens} mono={dim} />}
                    </span>
                  ) : line.kind === 'comment' ? (
                    <span
                      className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]"
                      style={{
                        paddingLeft: `${line.indent + 3}ch`,
                        textIndent: `-${line.indent + 3}ch`,
                      }}
                    >
                      <Tokens tokens={line.tokens} mono={dim} />
                    </span>
                  ) : (
                    // One wrapping run with a hanging indent: the code never breaks, the comment is
                    // an atomic inline-block, so it either fits at its aligned column or moves as a
                    // whole to the next visual line (and wraps inside itself if still too long).
                    <span
                      className="min-w-0 flex-1 whitespace-pre-wrap"
                      style={{
                        paddingLeft: `${line.wrapIndent}ch`,
                        textIndent: `-${line.wrapIndent}ch`,
                      }}
                    >
                      <span className="whitespace-pre">
                        <Tokens tokens={line.code} mono={dim} />
                      </span>
                      {line.gap}
                      <span className="inline-block max-w-full whitespace-pre-wrap indent-0 [overflow-wrap:anywhere]">
                        <Tokens tokens={line.comment} mono={dim} />
                      </span>
                    </span>
                  )}
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </figure>
  );
}
