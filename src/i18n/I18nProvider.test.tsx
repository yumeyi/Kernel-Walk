import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { format, type Locale } from './locales';
import { joinList, withColon } from './messages';
import {
  defineStrings,
  I18nProvider,
  useI18n,
  useLessonStrings,
  usePunctuation,
} from './I18nProvider';

const strings = defineStrings({
  en: { frames: '{n} frames are free', 'frames.one': '1 frame is free' },
  'zh-TW': { frames: '有 {n} 個空閒頁框' },
});

const wrap =
  (locale: Locale) =>
  ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale}>{children}</I18nProvider>
  );

describe('plural variants in t', () => {
  it('lesson t uses `.one` for n === 1 and the base key otherwise', () => {
    const { result } = renderHook(() => useLessonStrings(strings), { wrapper: wrap('en') });
    expect(result.current('frames', { n: 1 })).toBe('1 frame is free');
    expect(result.current('frames', { n: 3 })).toBe('3 frames are free');
  });

  it('lesson t falls back to the base key in a locale without `.one`', () => {
    const { result } = renderHook(() => useLessonStrings(strings), { wrapper: wrap('zh-TW') });
    expect(result.current('frames', { n: 1 })).toBe('有 1 個空閒頁框');
  });

  it('global t picks the singular action-log message', () => {
    const { result } = renderHook(() => useI18n(), { wrapper: wrap('en') });
    expect(result.current.t('actionLog.undone', { n: 1 })).toBe(
      'Undone: 1 step from this point on was dropped.',
    );
    expect(result.current.t('actionLog.undone', { n: 2 })).toBe(
      'Undone: 2 steps from this point on were dropped.',
    );
  });
});

describe('locale punctuation', () => {
  it('withColon uses a half-width colon and space in English, a full-width colon in Chinese', () => {
    expect(withColon('en', 'Mode')).toBe('Mode: ');
    expect(withColon('zh-TW', '模式')).toBe('模式：');
  });

  it('joinList separates names with “, ” / 「、」', () => {
    expect(joinList('en', ['P1', 'P2', 3])).toBe('P1, P2, 3');
    expect(joinList('zh-TW', ['P1', 'P2', 3])).toBe('P1、P2、3');
    expect(joinList('zh-TW', [])).toBe('');
  });

  it('useI18n exposes both helpers for the current locale', () => {
    const { result } = renderHook(() => useI18n(), { wrapper: wrap('zh-TW') });
    expect(result.current.withColon('模式')).toBe('模式：');
    expect(result.current.joinList(['A', 'B'])).toBe('A、B');
  });

  it('usePunctuation works without a provider (English) and follows the provider', () => {
    expect(renderHook(() => usePunctuation()).result.current.withColon('A')).toBe('A: ');
    const { result } = renderHook(() => usePunctuation(), { wrapper: wrap('zh-TW') });
    expect(result.current.withColon('甲')).toBe('甲：');
  });
});

describe('array narration params', () => {
  const strings = defineStrings({
    en: { stuck: 'Deadlocked: {set}.' },
    'zh-TW': { stuck: '死結：{set}。' },
  });

  it('format joins an array param with the given separator (default “, ”)', () => {
    expect(format('{set}', { set: ['P1', 'P2'] })).toBe('P1, P2');
    expect(format('{set}', { set: ['P1', 'P2'] }, '、')).toBe('P1、P2');
  });

  it('lesson t joins arrays with the locale separator', () => {
    const en = renderHook(() => useLessonStrings(strings), { wrapper: wrap('en') });
    expect(en.result.current('stuck', { set: ['P1', 'P3'] })).toBe('Deadlocked: P1, P3.');
    const zh = renderHook(() => useLessonStrings(strings), { wrapper: wrap('zh-TW') });
    expect(zh.result.current('stuck', { set: ['P1', 'P3'] })).toBe('死結：P1、P3。');
  });
});
