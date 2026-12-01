import type { Localized } from '@/i18n/locales';
import type { Input } from './engine';

export const PRESETS: { id: string; label: Localized; input: Input }[] = [
  { id: 'basic', label: { en: 'Basic', 'zh-TW': '基本' }, input: { values: [1, 2, 3] } },
  { id: 'empty', label: { en: 'Empty input', 'zh-TW': '空輸入' }, input: { values: [] } },
];
