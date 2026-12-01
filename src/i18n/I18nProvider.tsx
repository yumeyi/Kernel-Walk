import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { translate, type Locale, type Localized, type OneKey, type Params } from './locales';
import { joinList, MESSAGES, withColon, type MessageKey } from './messages';

interface I18nValue {
  locale: Locale;
  t: (key: MessageKey, params?: Params) => string;
  /** Pick the current-locale value of an inline `{ en, 'zh-TW' }` object. */
  tl: <T>(value: Localized<T>) => T;
  /** `label` plus the locale's colon (“Mode: ” / 「模式：」); render the value right after it. */
  withColon: (label: string) => string;
  /** Join a user-visible list of names with “, ” / 「、」. Tuples such as (3, 2, 1) keep “, ”. */
  joinList: (items: readonly (string | number)[]) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: (key, params) => translate(MESSAGES[locale], key, params, MESSAGES[locale]['punct.list']),
      tl: (v) => v[locale],
      withColon: (label) => withColon(locale, label),
      joinList: (items) => joinList(locale, items),
    }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

/**
 * Locale punctuation for shared components that may render outside an `I18nProvider` (charts in
 * unit tests); falls back to English there. Inside a provider it equals `useI18n()`'s helpers.
 */
export function usePunctuation(): Pick<I18nValue, 'withColon' | 'joinList'> {
  const locale = useContext(I18nContext)?.locale ?? 'en';
  return useMemo(
    () => ({
      withColon: (label: string) => withColon(locale, label),
      joinList: (items: readonly (string | number)[]) => joinList(locale, items),
    }),
    [locale],
  );
}

/**
 * Lesson-scoped string tables: both locales define the same keys, except that a singular variant
 * `<key>.one` (used by `t` when `params.n === 1`) may exist in one locale only — normally English.
 */
export type LessonStrings<K extends string> = Record<Locale, Record<K, string>>;

export function defineStrings<K extends string>(s: {
  en: Record<K, string>;
  'zh-TW': Record<Exclude<NoInfer<K>, OneKey<NoInfer<K>>>, string> &
    Partial<Record<OneKey<NoInfer<K>>, string>>;
}) {
  return s as LessonStrings<K>;
}

export function useLessonStrings<K extends string>(strings: LessonStrings<K>) {
  const { locale } = useI18n();
  return useCallback(
    (key: K, params?: Params) =>
      translate(strings[locale], key, params, MESSAGES[locale]['punct.list']),
    [strings, locale],
  );
}
