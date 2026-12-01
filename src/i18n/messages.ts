import en from './en.json';
import zhTW from './zh-TW.json';
import type { Locale, OneKey } from './locales';

type AnyKey = keyof typeof en;
/** Keys callers pass to `t`; the `.one` singular variants are picked by `t` itself. */
export type MessageKey = Exclude<AnyKey, OneKey<AnyKey>>;

/** A table with every base key; `.one` variants are optional (zh-TW normally has none). */
export type MessageTable = Record<MessageKey, string> & Partial<Record<OneKey<AnyKey>, string>>;

// Typing zh-TW against the English keys makes a missing translation a compile error.
const zh: MessageTable = zhTW;

export const MESSAGES: Record<Locale, MessageTable> = { en, 'zh-TW': zh };

/** Join the items of a user-visible list (names, ids): “P1, P2” / 「P1、P2」. Not for tuples (3, 2, 1). */
export function joinList(locale: Locale, items: readonly (string | number)[]): string {
  return items.join(MESSAGES[locale]['punct.list']);
}

/** `label` plus the locale's colon, for a label followed by a value: “Mode: ” / 「模式：」. */
export function withColon(locale: Locale, label: string): string {
  return label + MESSAGES[locale]['punct.colon'];
}
