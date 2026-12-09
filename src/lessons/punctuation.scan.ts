/**
 * Static checks for locale-dependent punctuation in view code (`punctuation.test.ts`).
 *
 * - `colon`: a label expression followed by a hard-coded colon — `{t('mode')}: {v}`,
 *   `` `${label}: ${v}` `` or `t('x') + ': '`. Chinese needs 「：」; use `withColon(label)`.
 * - `list`: `join(', ')` on a list a reader sees. Chinese separates names with 「、」; use
 *   `joinList(items)` in a view, or pass the array itself as a narration param (`format` joins
 *   arrays with the locale's separator).
 *
 * A line that is legitimately language-neutral (a tuple such as `(3, 2, 1)`, a code-like
 * `fd: 3`, a value typed back into an input) is skipped when it or the line above it contains
 * `i18n-ok` followed by the reason, e.g. `{/* i18n-ok: tuple *\/}` or `// i18n-ok: input text`.
 */

export type PunctRule = 'colon' | 'list';

const RULES: Record<PunctRule, RegExp> = {
  // `{expr}:` / `${expr}:` followed by a space, `{`, `<` or the end of the line (not `${a}:${b}`
  // keys), or a `': '` string concatenated with `+`.
  // `)}:` is a call with an object argument, `{t('n', { n })}: ` (Fix16 L-U25-04).
  colon:
    /(?:\$?\{[^{}\s][^{}]*[^{}\s]\}|\$?\{\w\}|\)\}):(?=[ {<]|$)|\+\s*['"`]: ?['"`]|['"`]: ?['"`]\s*\+/,
  list: /\.join\(\s*(['"`]), \1\s*\)/,
};

export interface PunctHit {
  rule: PunctRule;
  line: number;
  text: string;
}

export function scanPunctuation(source: string): PunctHit[] {
  const lines = source.split('\n');
  const hits: PunctHit[] = [];
  lines.forEach((text, i) => {
    if (/i18n-ok/.test(text) || /i18n-ok/.test(lines[i - 1] ?? '')) return;
    for (const rule of Object.keys(RULES) as PunctRule[])
      if (RULES[rule].test(text)) hits.push({ rule, line: i + 1, text: text.trim() });
  });
  return hits;
}
