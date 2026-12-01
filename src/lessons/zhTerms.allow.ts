/**
 * MDX lines where a zh term that `zhTerms.scan.ts` flags is right on purpose. MDX can't carry a
 * `term-ok` comment (`{/* … *\/}` trips the emphasis guard in `registry.test.ts`), so each
 * exception is listed here instead; `.ts` / `.tsx` files use `// term-ok: <reason>` on the line.
 *
 * `file` is the path from the repo root, `rule` the rule name, `snippet` a piece of the reported
 * snippet, `reason` why the term is right there. `zhTerms.test.ts` fails when an entry no longer
 * matches a finding, so remove it once the text changes.
 */
export interface TermAllow {
  file: string;
  rule: string;
  snippet: string;
  reason: string;
}

export const TERM_ALLOWED: readonly TermAllow[] = [];
