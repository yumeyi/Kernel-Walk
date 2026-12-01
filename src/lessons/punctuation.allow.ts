import type { PunctRule } from './punctuation.scan';

/**
 * Files allowed to hard-code English punctuation (see `punctuation.scan.ts`). The list is empty:
 * every file uses `withColon` / `joinList` / array params (or marks a line `i18n-ok: <reason>`
 * where the text is really language-neutral). `punctuation.test.ts` fails when a listed file no
 * longer offends; never add a file to it.
 */
export const PUNCT_ALLOWED: Record<PunctRule, readonly string[]> = {
  colon: [],
  list: [],
};
