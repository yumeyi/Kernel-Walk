export const LOCALES = ['en', 'zh-TW'] as const;
export type Locale = (typeof LOCALES)[number];
export type Localized<T = string> = Record<Locale, T>;

export const LOCALE_LABEL: Localized = { en: 'English', 'zh-TW': '繁體中文' };
export const LOCALE_STORAGE_KEY = 'osx.locale';

export function isLocale(v: string | undefined): v is Locale {
  return v !== undefined && (LOCALES as readonly string[]).includes(v);
}

export function detectLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(saved ?? undefined)) return saved as Locale;
  } catch {
    // storage may be unavailable (private mode); fall through to the browser language
  }
  const langs = typeof navigator !== 'undefined' ? navigator.languages : [];
  return langs.some((l) => /^zh/i.test(l)) ? 'zh-TW' : 'en';
}

export function saveLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // non-critical preference
  }
}

let onMissing: (key: string) => void = (key) => console.error(`Missing string: ${key}`);

/** Tests install a collector here; returns the previous handler so it can be restored. */
export function setMissingStringHandler(fn: (key: string) => void): (key: string) => void {
  const prev = onMissing;
  onMissing = fn;
  return prev;
}

/**
 * Look a key up in a string table. A key built at runtime (e.g. `` `do.${…}` ``) can be missing even
 * though it type-checks; report it and show the key instead of crashing the whole lesson.
 */
export function lookup(table: Readonly<Record<string, string | undefined>>, key: string): string {
  const v = table[key];
  if (v === undefined) {
    onMissing(key);
    return key;
  }
  return v;
}

/** A narration or message parameter; a list is joined with the locale's list separator. */
export type Param = string | number | readonly (string | number)[];
export type Params = Record<string, Param>;

/**
 * Replace `{name}` placeholders with params. Unknown placeholders are left visible to surface bugs.
 * An array param is joined with `listSep` (callers pass the locale's `punct.list`).
 */
export function format(template: string, params?: Params, listSep = ', '): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) => {
    if (!(k in params)) return m;
    const v = params[k]!;
    return typeof v === 'object' ? v.join(listSep) : String(v);
  });
}

/** Suffix of the singular variant of a string key (`steps` → `steps.one`). */
export const ONE_SUFFIX = '.one';

/** A key ending in `.one`: the singular variant of its base key, used when `n` is 1. */
export type OneKey<K extends string> = Extract<K, `${string}.one`>;

export function isOneKey(key: string): boolean {
  return key.endsWith(ONE_SUFFIX);
}

/** `steps.one` → `steps`; other keys are returned unchanged. */
export function baseKey(key: string): string {
  return isOneKey(key) ? key.slice(0, -ONE_SUFFIX.length) : key;
}

/**
 * Look up and format a string, choosing the singular variant: when `params.n` is the number 1 and
 * the table has `<key>.one`, that string is used instead of `<key>`. A locale that needs no
 * singular form (zh-TW) simply leaves `.one` out and gets the base string.
 */
export function translate(
  table: Readonly<Record<string, string | undefined>>,
  key: string,
  params?: Params,
  listSep?: string,
): string {
  const one = params?.n === 1 ? table[key + ONE_SUFFIX] : undefined;
  return format(one ?? lookup(table, key), params, listSep);
}

const placeholderNames = (s: string) => new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!));

/**
 * Consistency problems between the en and zh-TW versions of one string table (used by the
 * message and lesson-string tests). A key `<base>.one` whose base key exists (in either locale) is
 * a singular variant: it is optional per locale, its base must exist in the same locale, it may only
 * use the base's placeholders, and the base must take `{n}`. Every other key (including an ordinary
 * key that happens to end in `.one`, such as a state named `one`) must exist in both locales with
 * the same placeholders.
 */
export function stringTableProblems(
  en: Readonly<Record<string, string>>,
  zh: Readonly<Record<string, string>>,
): string[] {
  const problems: string[] = [];
  const isVariant = (k: string) => isOneKey(k) && (baseKey(k) in en || baseKey(k) in zh);
  const enBases = Object.keys(en).filter((k) => !isVariant(k));
  const zhBases = Object.keys(zh).filter((k) => !isVariant(k));
  for (const k of enBases) if (!(k in zh)) problems.push(`${k}: missing in zh-TW`);
  for (const k of zhBases) if (!(k in en)) problems.push(`${k}: missing in en`);
  for (const [locale, table] of [
    ['en', en],
    ['zh-TW', zh],
  ] as const) {
    for (const [k, v] of Object.entries(table)) {
      if (!isVariant(k)) continue;
      const base = table[baseKey(k)];
      if (base === undefined) {
        problems.push(`${k} (${locale}): no base key ${baseKey(k)} in ${locale}`);
        continue;
      }
      const allowed = placeholderNames(base);
      for (const p of placeholderNames(v))
        if (!allowed.has(p)) problems.push(`${k} (${locale}): {${p}} is not in ${baseKey(k)}`);
      if (!allowed.has('n')) problems.push(`${k} (${locale}): ${baseKey(k)} has no {n}`);
    }
  }
  for (const k of enBases) {
    if (zh[k] === undefined) continue;
    const a = [...placeholderNames(en[k]!)].sort().join();
    const b = [...placeholderNames(zh[k])].sort().join();
    if (a !== b) problems.push(`${k}: placeholders differ (en ${a} / zh-TW ${b})`);
  }
  return problems;
}

/** English text that hedges a count with `(s)` / `(es)` instead of a `.one` variant. */
export const PLURAL_HEDGE_RE = /\w\((?:s|es|ies)\)/;
