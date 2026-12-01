import type { Localized } from '@/i18n/locales';

export const PRESETS: { id: string; label: Localized; a: number; b: number }[] = [
  { id: 'small', label: { en: 'Small', 'zh-TW': '小' }, a: 3, b: 4 },
  { id: 'zero', label: { en: 'Zero', 'zh-TW': '零' }, a: 0, b: 9 },
];
