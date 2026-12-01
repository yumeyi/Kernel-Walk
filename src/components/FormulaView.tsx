import type { ReactNode } from 'react';

export interface FormulaLine {
  /** Left-hand label, e.g. "EAT". Omit on continuation lines. */
  lhs?: ReactNode;
  /** Relation operator between lhs and rhs (defaults to "="). Pass "" for prose/note lines. */
  op?: ReactNode;
  rhs: ReactNode;
  /** Emphasize the final result line. */
  result?: boolean;
}

/**
 * Shows a formula, then the same formula with the current numbers substituted, then the result —
 * so learners see where each number comes from.
 */
export function FormulaView({ lines, caption }: { lines: FormulaLine[]; caption?: string }) {
  return (
    <figure className="m-0">
      {caption && <figcaption className="label mb-1.5">{caption}</figcaption>}
      <div className="overflow-x-auto rounded-lg border border-border bg-surface-2 px-3 py-2">
        <table className="border-collapse text-sm tabular-nums">
          <tbody>
            {lines.map((l, i) => {
              const op = l.op === undefined ? '=' : l.op;
              return (
                <tr key={i} className={l.result ? 'text-base font-semibold text-accent' : ''}>
                  <td className="whitespace-nowrap py-0.5 pr-2 text-right align-top">{l.lhs}</td>
                  <td className="whitespace-nowrap py-0.5 pr-2 align-top text-muted">{op}</td>
                  {/* The right-hand side wraps on narrow screens instead of widening the stage. */}
                  <td className="break-words py-0.5 align-top sm:whitespace-nowrap">{l.rhs}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </figure>
  );
}
